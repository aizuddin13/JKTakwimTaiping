# Dokumentasi teknikal

Untuk sesiapa yang menyelenggara kod atau pangkalan data. Disemak terhadap kod `main` dan pangkalan data pada
31 Disember 2026.

## Gambaran keseluruhan

```mermaid
flowchart LR
  G["Guru<br>(tanpa log masuk)"] --> W
  A["Admin<br>(email + kata laluan)"] --> W
  W["Laman statik<br>GitHub Pages"] -->|"semak_lantikan(No. Gaji)"| F["Fungsi pangkalan data<br>had cubaan + suis perkongsian"]
  W -->|"baca / tulis jadual"| R["RLS<br>admin sahaja boleh tulis"]
  F --> D[("Supabase<br>PostgreSQL")]
  R --> D
```

- **Bahagian hadapan:** HTML dan JavaScript (ES module) biasa. Tiada rangka kerja, langkah *build* atau `npm install`.
- **Bahagian belakang:** Supabase, projek `jk-takwim-taiping` (PostgreSQL + Auth). Tiada pelayan sendiri atau Edge Function.
- **Pustaka luar:** `@supabase/supabase-js` sahaja, dimuat dari esm.sh pada versi yang dipin.
- **Ujian automatik:** tiada. Semak secara manual sebelum menerbitkan.

## Fail

| Fail | Tanggungjawab |
|---|---|
| `index.html` | Rangka halaman, semua CSS, Content Security Policy, tag pratonton WhatsApp |
| `src/app.js` | Keadaan app (`S`), log masuk, semua tab, muat dan simpan data |
| `src/config.js` | URL & kunci Supabase, nilai lalai surat, pengurusan tertinggi, amaran tarikh yang diabaikan |
| `src/pengiraanBeban.js` | Kira pemberat lantikan dan jumlah beban |
| `src/penyeimbang.js` | Pilih guru beban terendah untuk "Cadang guru" |
| `src/tarikhProgram.js` | Baca format tarikh, semak pertindihan |
| `src/suratLantikan.js` | Jana HTML surat, tarikh Hijrah, pembahagian muka surat |
| `src/supabaseData.js` | `muatConfig()` menukar jadual `jawatan` & `tetapan` kepada config pengiraan |
| `data/pemberat_jawatan.json` | Rujukan pemberat asal. **Tidak dibaca oleh app**; nilai sebenar ada dalam jadual `jawatan`. |
| `supabase/*.sql` | Sejarah perubahan pangkalan data |
| `contoh/` | Contoh surat |

`muatGuru()` dan `muatDanKira()` dalam `supabaseData.js` tidak digunakan oleh app semasa.

## Aliran data

1. `mula()` menyemak sesi log masuk. Tanpa sesi, halaman Semak Lantikan dipaparkan.
2. Selepas log masuk, `laluan()` mencari rekod `guru` yang `auth_id`-nya sepadan. Jika bukan admin, akses ditolak.
3. `muatSemua()` memuat semua jadual ke dalam `S`, 1000 baris setiap kali kerana had Supabase.
4. `kiraSemula()` menggabungkan guru, lantikan dan jawatankuasa **aktif**, kemudian mengira beban dan amaran tarikh.
5. Setiap simpanan menulis ke Supabase, kemudian `segarkan()` memuat semula semuanya.

Pengiraan dibuat dalam pelayar; beban tidak disimpan dalam pangkalan data.

## Pangkalan data

```mermaid
erDiagram
  guru ||--o{ lantikan : "memegang"
  jawatankuasa ||--o{ lantikan : "mengandungi"
  jawatan ||--o{ lantikan : "sebagai"
  guru {
    bigint id PK
    uuid auth_id "akaun log masuk, admin sahaja"
    text nama
    text no_kp UK "sensitif"
    text no_gaji UK "sensitif"
    int umur
    text peranan "admin atau guru"
    text email UK
    text jawatan_hakiki
    text gred
    text unit
  }
  jawatankuasa {
    bigint id PK
    text kod UK
    text nama
    text kategori "A hingga E"
    text tempoh "tahunan atau one_off"
    text skala "besar, sederhana, kecil"
    boolean fizikal
    boolean aktif
    text tarikh
    text tarikh_nota
  }
  jawatan {
    bigint id PK
    text nama UK
    numeric asas
    text kategori
    text tempoh_tetap
    text nota
  }
  lantikan {
    bigint id PK
    bigint guru_id FK
    bigint jk_id FK
    bigint jawatan_id FK
    text catatan "unit"
  }
```

- `lantikan` unik bagi gabungan (`guru_id`, `jk_id`, `jawatan_id`).
- Memadam guru atau jawatankuasa turut memadam lantikannya. Jawatan yang masih digunakan tidak boleh dipadam.
- `tetapan` ialah pasangan kunci–nilai: `faktor_tempoh`, `faktor_skala`, `had_umur_fizikal`, `jarak_minimum_hari`,
  `perkongsian_dibuka`.
- `private.cubaan_semak` menyimpan IP dan keputusan semakan No. Gaji selama kira-kira sehari untuk had cubaan. Skema
  `private` tidak dapat dicapai oleh pelawat, dan pengguna log masuk tiada kebenaran pada jadual ini.
- Jadual `*_sandaran_*` ialah salinan sebelum rombakan data. RLS hidup tanpa polisi, jadi tidak dapat dibaca melalui app.

### Akses

| | Pelawat | Admin |
|---|---|---|
| Jadual | Tiada akses | Baca dan tulis semua |
| `semak_lantikan()` | Boleh, jika perkongsian dibuka | Boleh, jika perkongsian dibuka |

Polisi RLS juga membenarkan pengguna log masuk bukan admin membaca rekod sendiri, tetapi app tidak menggunakan laluan
ini: hanya rekod admin dipautkan kepada akaun log masuk, melalui trigger yang memadankan email.

### `semak_lantikan(p_no_gaji)`

Satu-satunya laluan data tanpa log masuk. Fungsi ini:

1. menolak jika `perkongsian_dibuka` bukan `true`;
2. menolak jika terdapat 100 cubaan gagal daripada semua IP dalam 5 minit;
3. menolak jika terdapat 10 cubaan gagal daripada IP yang sama dalam 15 minit;
4. memulangkan nama, No. Gaji, No. K/P bertopeng (4 digit akhir) dan lantikan aktif, tanpa nilai pemberat;
5. memulangkan `catatan` sebagai `unit` bagi kod tertentu sahaja, kerana catatan lain mungkin nota dalaman.

## Logik pengiraan

```
pemberat   = asas × faktor_tempoh × faktor_skala      (dibundarkan 2 tempat perpuluhan)
beban guru = Σ pemberat, tidak termasuk jawatan kategori "pengurusan"
```

- `jawatan.tempoh_tetap`, jika diisi, mengatasi `jawatankuasa.tempoh`.
- Pengecualian pengurusan ditetapkan oleh `S.kecualiPengurusan` dalam `app.js`. Tiada suis untuknya dalam paparan.
- **Amaran tarikh** membandingkan setiap pasangan program seorang guru. Jarak 0 = bertindan; kurang daripada
  `jarak_minimum_hari` = terlalu rapat.
- **Had umur fizikal dimatikan.** Hidupkan sekatan dengan `SEKAT_UMUR_FIZIKAL` dalam `penyeimbang.js`. Amaran masih dikira
  oleh `semakKesesuaian()` tetapi tidak dipaparkan.

## Tetapan dalam `src/config.js`

| Nama | Guna |
|---|---|
| `SUPABASE_URL`, `SUPABASE_KEY` | Sambungan. Kunci *publishable* memang untuk umum. **Jangan sekali-kali letak kunci `service_role` / *secret* di sini.** |
| `MAKLUMAT_SEKOLAH` | Nilai lalai surat. Surat yang dicetak guru sentiasa menggunakan nilai ini. |
| `PENGURUSAN_TERTINGGI` | Label jawatan di bawah nama. Dipadankan mengikut nama penuh. |
| `ABAI_AMARAN_TARIKH` | Pasangan kod program yang amarannya tidak dipaparkan |

Jika URL Supabase ditukar, kemas kini juga `connect-src` dalam `index.html`; jika tidak, pelayar menyekat sambungan.

### Peraturan yang terikat pada kod jawatankuasa

Semak semua ini apabila kod dinomborkan semula. Jika terlepas, app tidak mengeluarkan ralat; ia cuma memberi hasil yang salah.

| Kod | Lokasi | Kesan |
|---|---|---|
| C13, D3, D4, D5, D6, E6-1 | `KOD_UNIT` dalam `suratLantikan.js` **dan** `semak_lantikan()` dalam pangkalan data | Unit dicetak dan dikongsi. Kedua-dua senarai mesti sama. |
| C13, E6-1 | `unitKokurikulum()` dalam `suratLantikan.js` | Kemasan teks unit |
| D3, D4, D5 | "Cadang guru" dalam `app.js` | Peraturan penasihat kokurikulum |
| C1, B1, B3 | `dikecualikanKokurikulum()` dalam `app.js` | Ketua Guru Asrama, Ketua Jabatan dan Ketua UPPM dikecualikan |
| Pasangan E | `ABAI_AMARAN_TARIKH` dalam `config.js` | Amaran tarikh disembunyikan |

### Senarai semak sesi baharu

- [ ] `src/config.js`: `sesi`, `rujukan`, `penandatangan`, `PENGURUSAN_TERTINGGI`, `ABAI_AMARAN_TARIKH`
- [ ] `index.html`: tahun dalam `og:title` dan `og:image:alt`
- [ ] `assets/pratonton.png`: jika tahun atau reka bentuk berubah, guna nama fail baharu kerana WhatsApp menyimpan gambar lama
- [ ] Jadual [peraturan yang terikat pada kod](#peraturan-yang-terikat-pada-kod-jawatankuasa) di atas

## Fail SQL

> **Jangan jalankan semula fail SQL lama pada pangkalan data sebenar.** Kod jawatankuasa telah dinomborkan semula selepas
> fail ini ditulis. Contohnya `E1` dalam fail ialah MyGift, tetapi kini `E1` ialah Pendaftaran Tingkatan 5.
> - `intensiti_tarikh.sql` akan menulis tarikh dan skala pada program yang salah.
> - `jawatankuasa_2027.sql` akan menukar nama pada kod yang salah.
> - `semak_lantikan.sql`, `perkongsian.sql`, `had_semakan.sql` dan `unit_kokurikulum.sql` akan menggantikan
>   `semak_lantikan()` dengan versi lama.

| No. | Fail | Kandungan | Status |
|---|---|---|---|
| 1–2 | `schema.sql` | Jadual, RLS, pemberat awal | Dipasang |
| 3 | `pautan_login.sql` | Pautan akaun ikut email | Dipasang, diganti sebahagiannya oleh 5 |
| 4–5 | `semak_lantikan.sql` | Semakan No. Gaji; maklumat staf; log masuk admin sahaja | Dipasang |
| 6 | `perkongsian.sql` | Suis perkongsian | Dipasang |
| 7 | `had_semakan.sql` | IP dipercayai dan had global | Dipasang |
| 8 | `jawatankuasa_2027.sql` | Senarai memo 2027 | Dipasang |
| 9 | `intensiti_tarikh.sql` | Skala ikut KPI, tarikh program | Dipasang |
| 10 | `unit_kokurikulum.sql` | Unit D3–D5 dalam semakan | Dipasang, diganti oleh 11 |
| 11 | `unit_lantikan.sql` | Tambah C13, D6, E6-1. **Versi semasa `semak_lantikan()`.** | Dipasang |
| 12 | `log_perubahan.sql` | Rekod perubahan admin | Dipasang, tetapi failnya belum ada dalam `main` (lihat di bawah) |
| – | `seed_jawatankuasa.sql` | Senarai awal jawatankuasa | Rujukan sejarah; bukan senarai semasa |

Fail ini tidak mencukupi untuk membina semula data semasa. Penomboran semula dan sebahagian besar pemberat jawatan dibuat
terus dalam pangkalan data. Bergantunglah pada sandaran.

## Operasi

### Menerbitkan perubahan

GitHub Pages menerbitkan kandungan `main` secara automatik. Selepas menolak perubahan ke `main`, tunggu beberapa minit dan
muat semula halaman; pelayar mungkin menyimpan versi lama seketika.

Perubahan pangkalan data berasingan: jalankan SQL dalam Supabase → **SQL Editor**, dan simpan failnya dalam `supabase/`.
Pasang perubahan pangkalan data **sebelum** menerbitkan kod yang memerlukannya.

### Jalankan di komputer sendiri

```bash
python3 -m http.server 8000
```

Buka http://localhost:8000. Membuka `index.html` terus sebagai fail tidak berfungsi.

> Salinan tempatan masih bersambung ke **pangkalan data sebenar**. Apa-apa yang disimpan semasa log masuk ialah perubahan sebenar.

### Sandaran

App tidak mempunyai butang sandaran. Sebelum rombakan besar, eksport `guru`, `jawatankuasa`, `jawatan`, `lantikan` dan
`tetapan` sebagai CSV dari Supabase → **Table Editor**.

Fail itu mengandungi data peribadi. Simpan di tempat selamat dan **jangan masukkan ke dalam repo ini kerana repo ini awam**.

### Jika laman tidak dapat memuatkan data

1. Buka dashboard Supabase dan semak status projek. Projek pelan percuma boleh dijeda jika lama tidak aktif; tekan **Restore project**.
2. Semak konsol pelayar. Ralat *Content Security Policy* bermaksud URL dalam `index.html` dan `config.js` tidak sepadan.
3. Semak bahawa esm.sh boleh dicapai, kerana pustaka Supabase dimuat dari situ.

## Kerja yang belum selesai

Status pada 31 Disember 2026:

| Perkara | Keadaan |
|---|---|
| Rekod Perubahan (siapa ubah apa dan bila) | Pangkalan data **sudah merekod**. Tab paparannya dan `log_perubahan.sql` masih dalam branch `claude/kind-cori-pzwmqv`, belum digabung ke `main`. |
| Panggilan harian supaya Supabase tidak dijeda | Siap dalam branch `claude/gallant-meitner-o58xuv`, belum digabung. |
| Perlindungan kata laluan bocor | Belum dihidupkan dalam tetapan Supabase Auth. |
