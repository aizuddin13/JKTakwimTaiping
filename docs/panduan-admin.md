# Panduan admin

Untuk pentadbir yang mengurus lantikan, data guru dan surat. Semua gambar menggunakan data contoh.

- [Log masuk](#log-masuk)
- [Aliran kerja biasa](#aliran-kerja-biasa)
- [Buka atau tutup perkongsian](#buka-atau-tutup-perkongsian)
- [Papan Beban](#papan-beban)
- [Lantikan](#lantikan)
- [Guru](#guru)
- [Jawatankuasa](#jawatankuasa)
- [Pemberat](#pemberat)
- [Surat Lantikan](#surat-lantikan)
- [Tambah admin dan kata laluan](#tambah-admin-dan-kata-laluan)
- [Tukar ke sesi baharu](#tukar-ke-sesi-baharu)
- [Masalah biasa](#masalah-biasa)

## Log masuk

Buka https://aizuddin13.github.io/JKTakwimTaiping/, pilih tab **Admin**, kemudian masukkan email dan kata laluan.

Semua admin mempunyai kuasa yang sama. Perubahan terus disimpan ke pangkalan data dan **tiada butang undur**.
Jika dua admin bekerja serentak, muat semula halaman untuk melihat perubahan admin yang satu lagi.

## Aliran kerja biasa

1. **Guru**: pastikan senarai guru & staf lengkap, terutamanya No. Gaji.
2. **Jawatankuasa**: semak kod, nama, tarikh dan skala.
3. **Lantikan**: lantik ahli bagi setiap jawatankuasa.
4. **Papan Beban**: cari guru yang terlalu berat, terlalu ringan atau mempunyai tarikh bertindan. Laraskan.
5. **Surat Lantikan**: semak pratonton surat.
6. **Perkongsian**: buka supaya guru boleh menyemak dan mencetak sendiri.

## Buka atau tutup perkongsian

Butang **Perkongsian** di bahagian atas mengawal semakan No. Gaji untuk semua guru sekali gus.

- **DIBUKA**: guru boleh menyemak dan mencetak surat. Perubahan yang anda buat selepas ini terus kelihatan kepada guru.
- **DITUTUP**: semua semakan ditolak. Tutup dahulu jika mahu membuat rombakan besar.

## Papan Beban

<img src="gambar/papan-beban.png" alt="Papan Beban dengan butiran lantikan seorang guru dibuka" width="800">

Menunjukkan jumlah beban setiap orang, disusun dari yang paling tinggi.

- **Klik nama** untuk melihat senarai lantikan dan cara bebannya dikira.
- Tapis mengikut kumpulan (Guru DG / kakitangan sokongan), jabatan, subjek, gred atau umur.
- Purata, tertinggi, terendah dan jurang dikira daripada **senarai yang sedang ditapis** sahaja.
- Warna palang: melebihi 125% purata, sekitar purata, atau bawah 75% purata.
- **⚠** bermaksud dua program guru itu bertindan atau terlalu rapat.

Jawatan berkategori *pengurusan* (Pengerusi, Timbalan Pengerusi, Penasihat dan seumpamanya) **tidak dikira** dalam
beban dan amaran tarikh. Lantikan itu tetap dipaparkan sebagai "tidak dikira" dan tetap dicetak dalam surat.

## Lantikan

<img src="gambar/lantikan.png" alt="Tab Lantikan: senarai ahli dan borang tambah lantikan" width="800">

### Tambah

1. Pilih **Jawatankuasa**.
2. Pilih **Jawatan**.
3. Cari dan pilih **Guru**. Senarai disusun dari beban terendah.
4. Isi **Unit / catatan** jika perlu, contohnya nama kelab.
5. Tekan **Lantik**. Jika ada amaran tarikh, anda akan diminta mengesahkan.

### Cadang guru

**Cadang guru** memilih guru dengan beban terendah. Anda masih perlu menekan **Lantik**. Cadangan ini:

- hanya mempertimbangkan guru gred DG; bagi kategori A, kakitangan sokongan turut dipertimbangkan;
- melangkau Pengetua, TP, rekod *placeholder* dan orang yang sudah ada dalam jawatankuasa itu;
- mengelakkan guru yang tarikh programnya bertindan, selagi ada calon lain;
- bagi Guru Penasihat / Ketua Guru Penasihat dalam D3, D4 dan D5: melangkau Ketua Guru Asrama, Ketua Jabatan dan
  Ketua UPPM, serta memastikan seorang guru memegang D3 **atau** D4 sahaja.

Peraturan ini untuk cadangan sahaja. Lantikan yang anda pilih sendiri tidak disekat.

### Unit / catatan

- Tekan **Unit** untuk mengubahnya, atau **Buang** untuk membuang lantikan.
- Unit bagi **C13, D3, D4, D5, D6 dan E6-1** dicetak dalam surat dan dilihat oleh guru.
  Catatan bagi jawatankuasa lain hanya dilihat oleh admin.
- Seorang guru tidak boleh memegang jawatan yang sama dua kali dalam jawatankuasa yang sama.
  Jika menjaga dua unit, tulis kedua-duanya dalam satu catatan.

## Guru

<img src="gambar/guru.png" alt="Tab Guru: senarai, borang tambah dan import" width="800">

- **No. Gaji** diperlukan untuk semakan guru. No. Gaji, No. K/P dan email tidak boleh sama antara dua orang.
- **Umur** dikira automatik daripada No. K/P.
- **Gred** bermula dengan `DG` dikira sebagai guru; selainnya kakitangan sokongan.
- **Padam** turut memadam semua lantikan orang itu.
- Untuk slot yang belum ada nama sebenar, masukkan perkataan `PLACEHOLDER` dalam **Jawatan**. Rekod itu tidak dicadangkan
  dan tidak dicetak surat.

### Import dari Excel

Susun lajur mengikut urutan ini, salin, tampal ke kotak import, kemudian tekan **Import**:

| nama | no_gaji | no_kp | jawatan | unit | email | gred |
|---|---|---|---|---|---|---|

- Baris tajuk boleh disertakan. Lajur yang tiada data boleh dibiarkan kosong.
- Import hanya **menambah** rekod baharu; ia tidak mengemas kini rekod sedia ada.
- Jika satu baris bermasalah atau bertindih, **tiada satu pun** diimport. Betulkan dan cuba semula.

## Jawatankuasa

<img src="gambar/jk.png" alt="Tab Jawatankuasa: senarai dan borang edit" width="800">

| Medan | Panduan |
|---|---|
| Kod | Mesti unik, contohnya `E12`. **Baca amaran di bawah sebelum menomborkan semula.** |
| Kategori | A Pengurusan & Pentadbiran, B Akademik, C Pembangunan Pelajar, D Pembangunan Bakat, E Program rasmi |
| Tempoh | Sepanjang tahun, atau one-off bagi program |
| Skala / intensiti | One-off: saiz program. Tahunan: kekerapan dan skop kerja mengikut KPI memo. |
| Tarikh | `11/1/2027`, `11/1/2027 - 15/1/2027`, atau beberapa tarikh dipisahkan dengan `;` |
| Nota tarikh | Untuk tarikh yang belum tepat, contohnya "Kalendar PG". Tidak disemak untuk pertindihan. |
| Program fizikal | Label sahaja buat masa ini; tidak menyekat lantikan. |
| Aktif | Nyahtanda untuk menyembunyikan jawatankuasa daripada beban, semakan dan surat tanpa memadam lantikannya. |

> **Jangan padam jika hanya mahu menyembunyikan.** Padam turut memadam semua lantikan di dalamnya. Nyahtanda **Aktif**.

> **Menomborkan semula kod:** beberapa peraturan app terikat pada kod tertentu (C13, D3–D6, E6-1, B1, B3, C1 dan
> pasangan program yang amarannya diabaikan). Selepas menukar kod ini, kod program perlu dikemas kini. Lihat
> [Peraturan yang terikat pada kod jawatankuasa](teknikal.md#peraturan-yang-terikat-pada-kod-jawatankuasa).

## Pemberat

<img src="gambar/pemberat.png" alt="Tab Pemberat: pemberat asas jawatan dan faktor" width="800">

```
pemberat = asas jawatan × faktor tempoh × faktor skala
```

Contoh: Setiausaha (asas 8) bagi program one-off (0.7) berskala besar (1.2) = 8 × 0.7 × 1.2 = **6.72**.

- Setiap baris jawatan disimpan berasingan. Tekan **Simpan** pada baris yang diubah.
- Perubahan terus mengubah beban **semua** guru.
- **Kategori** `pengurusan` bermaksud jawatan itu tidak dikira dalam beban.
- **Tempoh** "Sentiasa tahunan / one-off" mengatasi tempoh jawatankuasa.
- Jawatan yang masih digunakan dalam lantikan tidak boleh dipadam.
- **Jarak minimum antara program** menentukan bila amaran ⚠ dikeluarkan (lalai 7 hari).
- **Had umur JK fizikal** kini hanya menentukan pilihan penapis umur dalam tab Guru. Amaran dan sekatan umur dimatikan.

## Surat Lantikan

<img src="gambar/surat.png" alt="Tab Surat Lantikan: tetapan dan pratonton" width="800">

1. Pilih seorang guru, atau **Semua guru yang ada lantikan**.
2. Semak sesi, tarikh, Rujuk Kami, penandatangan dan saiz kertas.
3. Lihat pratonton, kemudian tekan **Cetak**.

- Tarikh surat dan tarikh **Berkuat kuasa mulai** ialah 1 Januari 2027 secara lalai. Ubahan dalam tab ini tidak
  mengubah surat yang dicetak guru sendiri; nilai lalai itu ditetapkan dalam `src/config.js`.
- Tarikh Hijrah dikira automatik dan mungkin tersasar sehari. Taip untuk menimpanya.
- Isi **b.p.** jika surat ditandatangani bagi pihak Pengetua.
- Nilai pemberat, No. K/P dan No. Gaji tidak dicetak.

> **Tetapan di sini tidak disimpan.** Ia kembali kepada nilai lalai apabila halaman dimuat semula, dan tidak memberi
> kesan kepada surat yang dicetak sendiri oleh guru. Untuk mengubah nilai lalai (nama penandatangan, Rujuk Kami, sesi),
> `src/config.js` perlu dikemas kini. Lihat [Dokumentasi teknikal](teknikal.md#tetapan-dalam-srcconfigjs).

## Semakan Guru

Menunjukkan siapa yang sudah menyemak lantikan dan menekan butang cetak. Rekod bermula pada 2 Januari 2027.

- Tapis "Belum semak", atau tekan **Salin nama belum semak** untuk menampal senarai nama dalam mesej peringatan.
- "Sudah cetak" bermaksud butang cetak ditekan, bukan surat pasti dicetak.
- Semakan semasa anda log masuk sebagai admin tidak dikira. Jika anda log keluar dan memasukkan No. Gaji orang lain, ia dikira sebagai semakan orang itu.

## Rekod Perubahan

Menunjukkan admin mana yang menambah, mengubah atau memadam data, dan bila. Rekod bermula pada 31 Disember 2026.

- Tapis ikut admin, perkara atau tindakan, atau cari nama guru dan jawatankuasa.
- Rekod dibuat secara automatik dan tidak boleh diubah atau dipadam melalui app.
- No. K/P dan No. Gaji tidak disimpan; rekod hanya menyatakan medan itu ditukar.
- "Sistem (terus dalam database)" bermaksud perubahan dibuat terus dalam Supabase, bukan melalui app.

## Tambah admin dan kata laluan

**Tambah admin**

1. Tab **Guru** → **Edit** orang itu → **Peranan: Admin** → isi **Email** → **Simpan**.
2. Supabase → **Authentication → Users → Add user → Create new user**: guna email yang sama, tetapkan kata laluan dan
   tanda **Auto Confirm User**.

Dalam tab Guru, label akan bertukar daripada "Tiada akaun" kepada "Akaun aktif" selepas halaman dimuat semula.

**Buang akses admin:** tukar peranannya kepada **Guru / Staf**. Anda tidak boleh menurunkan peranan sendiri.

**Tukar kata laluan sendiri:** butang **Tukar kata laluan** di bahagian atas. Minimum 8 aksara.

**Lupa kata laluan:** app tidak mempunyai pautan "lupa kata laluan". Seseorang yang mempunyai akses Supabase perlu memadam
pengguna itu dalam **Authentication → Users** dan menciptanya semula dengan email yang sama. Rekod guru dan lantikan
tidak terjejas; akaun baharu dipautkan semula mengikut email.

## Tukar ke sesi baharu

1. Tutup **Perkongsian**.
2. Buat sandaran data. Lihat [Sandaran](teknikal.md#sandaran).
3. Kemas kini guru yang bertukar masuk dan keluar.
4. Kemas kini nama, tarikh dan skala jawatankuasa mengikut memo baharu. Nyahaktifkan yang tiada.
5. Kemas kini lantikan.
6. Minta kod program dikemas kini: [senarai semak sesi baharu](teknikal.md#senarai-semak-sesi-baharu).
7. Semak beberapa surat, kemudian buka **Perkongsian**.

## Masalah biasa

| Masalah | Penyelesaian |
|---|---|
| Ramai guru mendapat "Terlalu banyak cubaan" | Had dikira ikut rangkaian, jadi pengguna Wi-Fi sekolah mungkin berkongsi had yang sama. Tunggu 15 minit atau guna data telefon. |
| Guru mendapat "No. gaji tidak dijumpai" | Semak No. Gaji dalam tab Guru. Huruf besar atau kecil tidak menjadi masalah. |
| "Rekod bertindih" | No. Gaji, No. K/P, email, kod jawatankuasa atau lantikan yang sama sudah wujud. |
| "Tidak boleh dipadam: rekod ini masih digunakan" | Jawatan itu masih dipegang seseorang. Tukar atau buang lantikannya dahulu. |
| "Bukan akaun admin" selepas log masuk | Email akaun tidak sama dengan email dalam tab Guru, atau peranannya bukan Admin. |
| Laman langsung tidak dapat memuatkan data | Semak sama ada projek Supabase aktif. Lihat [Operasi](teknikal.md#operasi). |
