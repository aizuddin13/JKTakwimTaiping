# JK Takwim Taiping

App agihan tugas jawatankuasa sekolah — agih tugas guru merentas jawatankuasa (kod A–E) berdasarkan sistem pemberat beban, dan jana surat lantikan automatik.

## Dokumentasi

| Untuk | Dokumen |
|---|---|
| Guru & staf | [Panduan guru](docs/panduan-guru.md): semak lantikan dan cetak surat |
| Admin | [Panduan admin](docs/panduan-admin.md): urus lantikan, guru, jawatankuasa, pemberat dan surat |
| Penyelenggara | [Dokumentasi teknikal](docs/teknikal.md): seni bina, pangkalan data, operasi dan sesi baharu |

## App

Laman: **https://aizuddin13.github.io/JKTakwimTaiping/**

- **Guru**: tiada log masuk. Masukkan No. Gaji untuk melihat lantikan sendiri dan mencetak surat lantikan (tanpa No. K/P dan pemberat). Had 10 cubaan gagal / 15 minit / IP, dan had global 100 cubaan gagal / 5 minit.
- **Admin**: log masuk dengan email + kata laluan. Akaun admin didaftarkan secara manual (lihat di bawah). Tab: Papan Beban, Lantikan (dengan cadangan guru beban terendah), Guru (termasuk import dari Excel), Jawatankuasa, Pemberat, Surat Lantikan, Semakan Guru, Rekod Perubahan.

Backend: Supabase projek `jk-takwim-taiping`.

## Struktur

```
index.html                   UI (GitHub Pages)
src/app.js                   Logik UI
src/config.js                URL & kunci publishable Supabase
data/pemberat_jawatan.json   Rujukan pemberat asal (tidak dibaca oleh app; nilai sebenar dalam jadual `jawatan`)
src/pengiraanBeban.js        Kira pemberat jawatan & jumlah beban guru
src/penyeimbang.js           Auto-balance slot kosong + kekangan umur/fizikal
src/supabaseData.js          Jambatan data Supabase -> fungsi pengiraan
src/tarikhProgram.js         Tarikh program + semakan tarikh bertindan / terlalu rapat bagi seorang guru
src/suratLantikan.js         Jana surat lantikan format memograf MARA (HTML, tarikh Hijrah, muka surat)
supabase/schema.sql          Migration 1–2: jadual + RLS + seed pemberat
supabase/pautan_login.sql    Migration 3: pautan login ikut email
supabase/semak_lantikan.sql  Migration 4: semakan guru ikut No. Gaji + had cubaan
supabase/perkongsian.sql     Migration 6: suis perkongsian lantikan kepada guru
supabase/had_semakan.sql     Migration 7: IP dipercayai + had global untuk semakan
supabase/jawatankuasa_2027.sql  Migration 8: selaraskan jawatankuasa dengan memo Sesi 2027
supabase/intensiti_tarikh.sql   Migration 9: intensiti JK ikut KPI + tarikh program (amaran tarikh bertindan)
supabase/unit_kokurikulum.sql   Migration 10: unit D3–D5 dalam semakan guru
supabase/unit_lantikan.sql      Migration 11: tambah unit C13, D6, E6-1
supabase/log_perubahan.sql      Migration 12: rekod perubahan (admin mana ubah apa, bila) melalui trigger
supabase/semakan_guru.sql       Migration 13: guru yang sudah semak / tekan cetak (versi semasa semak_lantikan)
supabase/seed_jawatankuasa.sql  Senarai awal jawatankuasa Sesi 2027 (kod sudah dinomborkan semula selepas ini)
contoh/                      Contoh output
docs/                        Panduan guru, panduan admin, dokumentasi teknikal
```

> Semua migration sudah dipasang. **Jangan jalankan semula fail SQL lama**: kod jawatankuasa sudah dinomborkan semula,
> jadi tarikh, skala dan nama akan ditulis pada jawatankuasa yang salah. Lihat [Fail SQL](docs/teknikal.md#fail-sql).

## Surat lantikan (format memograf MARA)

Surat dijana mengikut format memograf rasmi MARA: kepala **mara memograf**, jadual rujukan
(Kepada / Daripada / Salinan Kepada / Bilangan / Rujuk Kami / Tarikh / Rujuk Tuan), tajuk huruf besar,
pembukaan "Dengan segala hormatnya perkara di atas adalah dirujuk.", jadual lantikan, "Sekian.",
cogan kata (MALAYSIA MADANI / BERKHIDMAT UNTUK NEGARA / LUAR BANDAR SEJAHTERA),
"Saya yang menjalankan amanah," + nama & jawatan penandatangan, dan kaki logo MARA 60 tahun "Amanah Rakyat".

- Nilai lalai (nama sekolah, negeri, Rujuk Kami, nama & jawatan penandatangan) di `src/config.js` (`MAKLUMAT_SEKOLAH`).
- Dalam tab **Surat Lantikan** admin boleh mengubah sesi, tarikh, tarikh Hijrah (dikira automatik ±1 hari, boleh ditimpa),
  Rujuk Kami, salinan kepada, penandatangan, jawatan, dan "b.p." (bagi pihak).
- Jadual dalam surat hanya memaparkan Bil., Jawatankuasa/Program dan Jawatan — nilai pemberat tidak dicetak.
- Bagi homeroom (C13), kokurikulum D3 (Sukan & Permainan), D4 (Kelab & Persatuan) dan D5 (Badan Beruniform),
  badan kepimpinan pelajar (D6) dan rumah sukan (E6-1), unit lantikan (medan **Unit / catatan**) dicetak bersama
  nama jawatankuasa, cth "D3 Jawatankuasa Sukan & Permainan (Bola Sepak)". Semakan guru tanpa log masuk mendapat
  unit ini daripada `semak_lantikan()` (Migration 11, `supabase/unit_lantikan.sql`); catatan kategori lain tidak dikongsi.
- Surat yang dicetak guru sendiri (tanpa log masuk) menggunakan nilai lalai (kertas A4).
- **Saiz kertas** boleh dipilih (A4, F4/Folio, Letter, Legal, A5). Surat dibahagikan kepada muka surat oleh
  `paginasiSurat()` mengikut saiz itu, berpandukan Garis Panduan Penyediaan Surat Rasmi:
  - nombor rujukan surat di atas sebelah kiri dan nombor muka surat di tengah bawah, mulai muka surat 2;
  - nombor muka surat bermula semula bagi setiap guru apabila semua surat dicetak sekali gus;
  - pengakhiran surat (perenggan akhir hingga kaki surat) tidak dipisahkan, jadi muka surat terakhir tidak
    mengandungi tandatangan sahaja;
  - baris jadual lantikan tidak dipotong dan pengepala jadual diulang pada muka surat baharu.

## Formula pemberat

```
pemberat_akhir = asas_jawatan × faktor_tempoh × faktor_skala
faktor_tempoh : tahunan = 1.0 , one-off = 0.7
faktor_skala  : besar = 1.2 , sederhana = 1.0 , kecil = 0.8
                one-off = saiz program; tahunan = intensiti kerja JK (ikut KPI memo 2027)
beban_guru    = Σ pemberat jawatan guru (tidak termasuk jawatan kategori pengurusan)
```

Nilai asas pemberat ditala dalam tab **Pemberat** (jadual `jawatan` di Supabase).

## Elak Supabase di-pause

Projek Supabase pelan percuma di-pause selepas kira-kira 7 hari kurang aktiviti. `.github/workflows/kekal-aktif.yml`
membaca pangkalan data sekali sehari (10:23 pagi) untuk mengelakkannya; ini membantu tetapi tidak dijamin oleh Supabase.

- Jalankan sendiri: GitHub → **Actions → Kekalkan Supabase aktif → Run workflow**.
- GitHub mematikan jadual ini jika repo public tiada aktiviti selama 60 hari. Hidupkan semula di halaman yang sama (**Enable workflow**).
- Jika projek sudah di-pause: dashboard Supabase → **Restore project**.

## Keselamatan data

- RLS: guru hanya nampak rekod & lantikan **sendiri**; admin urus semua.
- No. K/P & No. Gaji dilindungi di peringkat pangkalan data.
- Jawatankuasa & pemberat boleh ditambah/dibuang/dinamakan semula oleh admin.
- Semakan No. Gaji (tanpa log masuk) dihadkan ikut IP yang dipercayai (`cf-connecting-ip` / elemen terakhir `x-forwarded-for`) dan had global — lihat `supabase/had_semakan.sql`.
- Perubahan pada guru, jawatankuasa, jawatan, lantikan dan tetapan dicatat dalam `log_perubahan` bersama nama admin. Admin boleh membaca sahaja; No. K/P & No. Gaji tidak disimpan dalam rekod.
- Pustaka `supabase-js` dipin pada versi tepat di `src/app.js`; `index.html` menetapkan Content Security Policy (skrip hanya dari laman ini & esm.sh, sambungan hanya ke Supabase). Jika URL Supabase ditukar di `src/config.js`, kemas kini juga `connect-src` dalam `index.html`.

## Intensiti beban & amaran tarikh

- **Intensiti (KPI):** skala JK tahunan A–D ditetapkan ikut kekerapan & skop KPI dalam memo 2027
  (cth mesyuarat bulanan / pemeriksaan mingguan = besar; 1–4 kali setahun = kecil). KPI teks kekal dalam memo.
- **Tarikh program:** lajur `tarikh` (cth `11/1/2027 - 15/1/2027; 16/3/2027`) dan `tarikh_nota` (cth "Kalendar PG").
  Guru yang dilantik dalam dua program bertindan atau jaraknya kurang daripada `jarak_minimum_hari` (lalai 7, tab Pemberat)
  ditanda ⚠ di Papan Beban & Lantikan; "Cadang guru" mengelakkan guru sebegini.
- **Abai amaran:** pasangan program yang memang dirancang serentak (cth E1 & E2 Pendaftaran) disenaraikan dalam
  `ABAI_AMARAN_TARIKH` di `src/config.js` — amaran antara pasangan ini tidak dipaparkan.
  Senarai ini ikut kod semasa: kemas kini apabila kod program dinomborkan semula.

## Fungsi utama

| Fungsi | Fail | Guna |
|---|---|---|
| `kiraBebanGuru` | pengiraanBeban.js | Jumlah beban seorang guru |
| `agihSeimbang` | penyeimbang.js | Agih slot kosong secara rata |
| `semakKesesuaian` | penyeimbang.js | Amaran JK fizikal vs umur (paparan dimatikan) |
| `muatConfig` | supabaseData.js | Muat pemberat & tetapan dari Supabase |
| `suratHTML` | suratLantikan.js | Jana surat lantikan |
| `semakTarikh` | tarikhProgram.js | Amaran program bertindan / terlalu rapat |

## Daftar akaun admin (manual)

1. Supabase → **Authentication → Sign In / Providers**: matikan **Allow new users to sign up**.
2. Supabase → **Authentication → Users → Add user → Create new user**: isi email + kata laluan, tanda **Auto Confirm User**.
3. Supabase → **SQL Editor**, jalankan (ganti email):
   ```sql
   update guru set email = lower('email-admin@contoh.com') where id = 1 and peranan = 'admin';
   ```
   Untuk admin tambahan:
   ```sql
   insert into guru (nama, email, peranan) values ('Nama Admin', lower('email@contoh.com'), 'admin');
   ```
Akaun log masuk dipautkan ke rekod admin secara automatik ikut email (urutan langkah 2 dan 3 tidak penting).
