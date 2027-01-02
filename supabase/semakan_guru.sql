-- Migration 13: rekod guru yang sudah menyemak lantikan dan menekan "Cetak surat lantikan".
-- Satu baris bagi setiap guru (tarikh pertama / terakhir dan bilangan); tiada IP atau maklumat peranti.
-- Hanya admin boleh membaca. Selain blok rekod itu, semak_lantikan() sama dengan Migration 11.

create table public.semakan_guru (
  guru_id       bigint primary key references public.guru(id) on delete cascade,
  semak_pertama timestamptz not null default now(),
  semak_akhir   timestamptz not null default now(),
  bil_semak     int not null default 1,
  cetak_pertama timestamptz,
  cetak_akhir   timestamptz,
  bil_cetak     int not null default 0
);

alter table public.semakan_guru enable row level security;
revoke all on public.semakan_guru from anon, authenticated;
grant select on public.semakan_guru to authenticated;
create policy baca_semakan_guru on public.semakan_guru for select to authenticated using (private.is_admin());

-- Dipanggil apabila guru menekan butang cetak. Tidak memulangkan apa-apa, supaya tidak boleh digunakan
-- untuk meneka No. Gaji; hanya dikira jika guru itu baru menyemak dalam tempoh sehari.
create function public.catat_cetak(p_no_gaji text)
returns void
language sql
security definer
set search_path to 'public'
as $$
  update semakan_guru s
  set cetak_pertama = coalesce(s.cetak_pertama, now()), cetak_akhir = now(), bil_cetak = s.bil_cetak + 1
  from guru g
  where g.id = s.guru_id
    and lower(trim(g.no_gaji)) = lower(trim(p_no_gaji))
    and s.semak_akhir > now() - interval '1 day'
    and not private.is_admin();
$$;

revoke execute on function public.catat_cetak(text) from public;
grant execute on function public.catat_cetak(text) to anon, authenticated;

create or replace function public.semak_lantikan(p_no_gaji text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_hdr         json;
  v_xff         text;
  v_ip          text;
  v_gagal       int;
  v_gagal_semua int;
  v_guru        guru%rowtype;
  v_kunci       text := lower(trim(coalesce(p_no_gaji, '')));
  v_buka        boolean;
begin
  select coalesce((nilai #>> '{}')::boolean, false) into v_buka
  from tetapan where kunci = 'perkongsian_dibuka';
  if not coalesce(v_buka, false) then
    raise exception 'Agihan tugas jawatankuasa belum dikongsi. Sila semak semula kemudian.' using errcode = 'P0001';
  end if;

  -- IP pemanggil daripada header yang boleh dipercayai (nama header huruf kecil dalam PostgREST).
  begin
    v_hdr := (current_setting('request.headers', true))::json;
  exception when others then
    v_hdr := null;
  end;
  v_xff := coalesce(v_hdr ->> 'x-forwarded-for', '');
  v_ip := coalesce(
    nullif(trim(v_hdr ->> 'cf-connecting-ip'), ''),
    nullif(trim(reverse(split_part(reverse(v_xff), ',', 1))), ''),   -- elemen TERAKHIR
    'tidak-diketahui');

  -- Had global (semua IP): 100 cubaan gagal / 5 minit.
  select count(*) into v_gagal_semua from private.cubaan_semak
  where not berjaya and masa > now() - interval '5 minutes';
  if v_gagal_semua >= 100 then
    raise exception 'Sistem semakan sedang sibuk. Sila cuba lagi selepas beberapa minit.' using errcode = 'P0001';
  end if;

  -- Had per IP: 10 cubaan gagal / 15 minit.
  select count(*) into v_gagal from private.cubaan_semak
  where ip = v_ip and not berjaya and masa > now() - interval '15 minutes';
  if v_gagal >= 10 then
    raise exception 'Terlalu banyak cubaan. Sila cuba lagi selepas 15 minit.' using errcode = 'P0001';
  end if;

  if length(v_kunci) < 3 then
    return null;
  end if;

  select * into v_guru from guru where lower(trim(no_gaji)) = v_kunci limit 1;

  delete from private.cubaan_semak where masa < now() - interval '1 day';
  insert into private.cubaan_semak (ip, berjaya) values (v_ip, v_guru.id is not null);

  if v_guru.id is null then
    return null;
  end if;

  -- Rekod semakan guru. Panggilan terus dalam SQL (tiada header) dan semakan oleh admin tidak dikira.
  if v_hdr is not null and not private.is_admin() then
    insert into semakan_guru as s (guru_id) values (v_guru.id)
    on conflict (guru_id) do update set semak_akhir = now(), bil_semak = s.bil_semak + 1;
  end if;

  return jsonb_build_object(
    'nama', v_guru.nama,
    'no_gaji', v_guru.no_gaji,
    'no_kp', case when v_guru.no_kp is null then null
                  else repeat('*', greatest(length(v_guru.no_kp) - 4, 0)) || right(v_guru.no_kp, 4) end,
    'lantikan', coalesce((
      select jsonb_agg(jsonb_build_object(
               'kod', j.kod, 'jk', j.nama, 'kategori', j.kategori, 'jawatan', w.nama,
               'tempoh', j.tempoh, 'skala', j.skala, 'fizikal', j.fizikal,
               'unit', case when j.kod in ('C13', 'D3', 'D4', 'D5', 'D6', 'E6-1') then nullif(trim(l.catatan), '') end)
             order by j.kategori, nullif(substring(j.kod from '\d+'), '')::int, j.nama)
      from lantikan l
      join jawatankuasa j on j.id = l.jk_id and j.aktif
      join jawatan w on w.id = l.jawatan_id
      where l.guru_id = v_guru.id), '[]'::jsonb)
  );
end $$;

revoke execute on function public.semak_lantikan(text) from public;
grant execute on function public.semak_lantikan(text) to anon, authenticated;
