-- Migration 12: rekod perubahan (siapa ubah apa, bila) bagi guru, jawatankuasa, jawatan, lantikan dan tetapan.
-- Dicatat oleh trigger, jadi semua perubahan direkod walaupun dibuat di luar app.
-- Admin boleh membaca sahaja; tiada polisi tulis, jadi rekod tidak boleh diubah atau dipadam melalui app.
-- No. K/P dan No. Gaji tidak disimpan dalam rekod: hanya fakta bahawa medan itu ditukar.

create table public.log_perubahan (
  id        bigint generated always as identity primary key,
  masa      timestamptz not null default now(),
  oleh_id   uuid,
  oleh      text not null,
  jadual    text not null,
  tindakan  text not null check (tindakan in ('TAMBAH', 'UBAH', 'PADAM')),
  rekod_id  text,
  sasaran   text,                                -- nama yang boleh dibaca, kekal walaupun rekod dipadam
  perubahan jsonb not null default '[]'::jsonb   -- [{medan, lama, baru}]
);

alter table public.log_perubahan enable row level security;
revoke all on public.log_perubahan from anon, authenticated;
grant select on public.log_perubahan to authenticated;
create policy baca_log on public.log_perubahan for select to authenticated using (private.is_admin());

-- Bentuk rekod yang boleh dibaca: id ditukar kepada nama, medan dalaman dibuang.
create function private.rekod_log(p_jadual text, r jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if r is null then
    return '{}'::jsonb;
  end if;
  if p_jadual = 'lantikan' then
    -- Apabila guru / jawatankuasa dipadam, lantikannya turut dipadam selepas rekod induk hilang;
    -- nama diambil daripada catatan PADAM induk itu.
    return jsonb_strip_nulls(jsonb_build_object(
      'guru', coalesce(
        (select g.nama from guru g where g.id = (r ->> 'guru_id')::bigint),
        (select x.sasaran from log_perubahan x where x.jadual = 'guru' and x.tindakan = 'PADAM'
           and x.rekod_id = r ->> 'guru_id' order by x.id desc limit 1),
        'Guru #' || (r ->> 'guru_id')),
      'jawatankuasa', coalesce(
        (select concat_ws(' ', j.kod, j.nama) from jawatankuasa j where j.id = (r ->> 'jk_id')::bigint),
        (select x.sasaran from log_perubahan x where x.jadual = 'jawatankuasa' and x.tindakan = 'PADAM'
           and x.rekod_id = r ->> 'jk_id' order by x.id desc limit 1),
        'Jawatankuasa #' || (r ->> 'jk_id')),
      'jawatan', (select w.nama from jawatan w where w.id = (r ->> 'jawatan_id')::bigint),
      'catatan', r -> 'catatan'));
  end if;
  return jsonb_strip_nulls(r - array['id', 'auth_id', 'dicipta', 'umur', 'kunci']);
end $$;

create function private.catat_perubahan()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_lama_asal jsonb;
  v_baru_asal jsonb;
  v_rekod     jsonb;
  v_lama      jsonb;
  v_baru      jsonb;
  v_papar     jsonb;
  v_ubah      jsonb;
begin
  if tg_op <> 'INSERT' then v_lama_asal := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_baru_asal := to_jsonb(new); end if;
  v_rekod := coalesce(v_baru_asal, v_lama_asal);
  v_lama  := private.rekod_log(tg_table_name, v_lama_asal);
  v_baru  := private.rekod_log(tg_table_name, v_baru_asal);
  v_papar := case when tg_op = 'DELETE' then v_lama else v_baru end;

  select coalesce(jsonb_agg(jsonb_build_object(
           'medan', k,
           'lama', case when k in ('no_kp', 'no_gaji') and v_lama ? k then '"(dilindungi)"'::jsonb else v_lama -> k end,
           'baru', case when k in ('no_kp', 'no_gaji') and v_baru ? k then '"(dilindungi)"'::jsonb else v_baru -> k end)
           order by k), '[]'::jsonb)
    into v_ubah
  from jsonb_object_keys(v_lama || v_baru) k
  where v_lama -> k is distinct from v_baru -> k;

  -- Simpan tanpa apa-apa perubahan sebenar tidak direkod.
  if not (tg_op = 'UPDATE' and v_ubah = '[]'::jsonb) then
    insert into log_perubahan (oleh_id, oleh, jadual, tindakan, rekod_id, sasaran, perubahan)
    values (
      auth.uid(),
      coalesce((select g.nama from guru g where g.auth_id = auth.uid() limit 1),
               auth.jwt() ->> 'email', 'Sistem (terus dalam database)'),
      tg_table_name,
      case tg_op when 'INSERT' then 'TAMBAH' when 'UPDATE' then 'UBAH' else 'PADAM' end,
      coalesce(v_rekod ->> 'id', v_rekod ->> 'kunci'),
      case tg_table_name
        when 'lantikan' then concat_ws(' — ', v_papar ->> 'guru', v_papar ->> 'jawatankuasa')
        when 'jawatankuasa' then concat_ws(' ', v_rekod ->> 'kod', v_rekod ->> 'nama')
        when 'tetapan' then v_rekod ->> 'kunci'
        else v_rekod ->> 'nama' end,
      v_ubah);
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

revoke execute on function private.rekod_log(text, jsonb), private.catat_perubahan() from public;

-- PADAM dicatat BEFORE supaya catatan induk wujud sebelum lantikan berkaitan dipadam secara automatik.
do $$
declare t text;
begin
  foreach t in array array['guru', 'jawatankuasa', 'jawatan', 'lantikan', 'tetapan'] loop
    execute format('create trigger log_simpan after insert or update on public.%I for each row execute function private.catat_perubahan()', t);
    execute format('create trigger log_padam before delete on public.%I for each row execute function private.catat_perubahan()', t);
  end loop;
end $$;
