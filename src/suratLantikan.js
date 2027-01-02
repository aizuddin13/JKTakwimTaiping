// suratLantikan.js
// Jana SATU surat lantikan per guru, senaraikan semua lantikan + jumlah beban.
// Format mengikut memograf rasmi MARA (kepala "mara memograf", jadual rujukan,
// cogan kata, "Saya yang menjalankan amanah," dan kaki "Amanah Rakyat").
// Data boleh datang daripada muatDanKira() (supabaseData.js).

import { kiraBebanGuru } from "./pengiraanBeban.js";

// Logo ulang tahun MARA (kaki surat) — URL mutlak supaya sah dalam iframe pratonton
// dan tetingkap cetak (about:blank) yang dibuka oleh app.
const LOGO_KAKI = new URL("../assets/logo-mara-60.png", import.meta.url).href;

const BULAN_MASIHI = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const BULAN_HIJRAH = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jamadilawal", "Jamadilakhir", "Rejab", "Syaaban", "Ramadan", "Syawal", "Zulkaedah", "Zulhijjah"];

const dd = (n) => String(n).padStart(2, "0");

// Terima "YYYY-MM-DD" atau objek Date; pulangkan Date tempatan (atau null jika tidak sah).
function keDate(t) {
  if (t instanceof Date) return isNaN(t) ? null : t;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t || ""));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Tarikh Masihi mengikut format memograf: 14.01.2026
export function tarikhMasihi(t) {
  const d = keDate(t);
  return d ? `${dd(d.getDate())}.${dd(d.getMonth() + 1)}.${d.getFullYear()}` : "";
}

// Tarikh Masihi panjang: 14 Januari 2026 (digunakan dalam isi surat)
export function tarikhPanjang(t) {
  const d = keDate(t);
  return d ? `${d.getDate()} ${BULAN_MASIHI[d.getMonth()]} ${d.getFullYear()}` : "";
}

// Anggaran tarikh Hijrah: 24 Rejab 1447H.
// Kalendar Hijrah Malaysia boleh berbeza ±1 hari daripada pengiraan — admin boleh
// menimpa nilai ini dalam tetapan surat.
export function tarikhHijrah(t) {
  const d = keDate(t);
  if (!d) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-civil", { day: "numeric", month: "numeric", year: "numeric" })
      .formatToParts(d);
    const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
    const bulan = BULAN_HIJRAH[Number(p.month) - 1];
    if (!bulan) return "";
    return `${dd(p.day)} ${bulan} ${p.year}H`;
  } catch {
    return "";
  }
}

// Unit lantikan: homeroom (C13), kokurikulum (D3 Sukan & Permainan, D4 Kelab & Persatuan, D5 Badan
// Beruniform), badan kepimpinan pelajar (D6) dan rumah sukan (E6-1).
// Admin: lantikan.catatan. Semakan guru (semak_lantikan): medan 'unit' — senarai kod mesti sepadan.
// (Nama fungsi dikekalkan supaya app.js dan fail ini serasi walaupun salah satu masih dalam cache pelayar.)
const KOD_UNIT = ["C13", "D3", "D4", "D5", "D6", "E6-1"];
export function unitKokurikulum(l) {
  if (!l || !KOD_UNIT.includes(l.kod)) return "";
  const unit = String(l.unit ?? l.catatan ?? "").trim();
  // Catatan yang hanya mengulang jawatan (cth D6 "Ketua Penyelaras") bukan unit.
  if (unit === String(l.jawatan ?? "").trim()) return "";
  // Buang perkataan yang sudah ada dalam nama jawatankuasa:
  // "Rumah Sukan (Nilam) Biru" -> "Nilam (Biru)", "Homeroom Capable T4" -> "Capable T4".
  if (l.kod === "E6-1") return unit.replace(/^Rumah Sukan \(([^)]+)\)\s*(.+)$/, "$1 ($2)");
  if (l.kod === "C13") return unit.replace(/^Homeroom\s+/, "");
  return unit;
}

// Nama jawatankuasa beserta unit: "Jawatankuasa Sukan & Permainan (Bola Sepak)".
// Jika unit sudah berkurungan, cth "Persatuan Bulan Sabit Merah (PBSM)", atau nama jawatankuasa
// berakhir dengan kurungan, cth "... (SKP)", guna sengkang supaya tiada kurungan berganda.
export function namaJkDenganUnit(jk, unit) {
  if (!unit) return jk || "";
  return /[()]/.test(unit) || /\)\s*$/.test(jk || "") ? `${jk} – ${unit}` : `${jk} (${unit})`;
}

// Hasilkan struktur data surat (untuk render ke HTML/PDF/templat lain).
export function dataSurat(guru, config, maklumatSekolah = {}) {
  const beban = kiraBebanGuru(guru, config);
  const sesi = maklumatSekolah.sesi || "";
  const sekolah = maklumatSekolah.nama || "Maktab Rendah Sains MARA Taiping";
  const negeri = maklumatSekolah.negeri || "Perak";
  const tarikh = maklumatSekolah.tarikh || new Date().toISOString().slice(0, 10);
  return {
    sekolah,
    negeri,
    tajuk: maklumatSekolah.tajuk
      || `LANTIKAN JAWATANKUASA${sesi ? " SESI " + sesi : ""} ${sekolah.toUpperCase()}, ${negeri.toUpperCase()}`,
    sesi,
    tarikh,
    tarikhMasihi: tarikhMasihi(tarikh),
    berkuatKuasa: tarikhPanjang(maklumatSekolah.berkuatKuasa),
    tarikhHijrah: maklumatSekolah.tarikhHijrah || tarikhHijrah(tarikh),
    rujukan: maklumatSekolah.rujukan || "MRSMTPG.100-4/1/4 (   )",
    daripada: maklumatSekolah.daripada || `Pengetua ${sekolah}, ${negeri}`,
    salinan: maklumatSekolah.salinan || "",
    guru: { nama: guru.nama, no_kp: guru.no_kp || "", no_gaji: guru.no_gaji || "", jawatan: guru.jawatan_hakiki || "" },
    lantikan: beban.butiran.map((b, i) => ({
      bil: i + 1,
      jk: namaJkDenganUnit(guru.lantikan[i]?.jk || b.jawatan, unitKokurikulum(guru.lantikan[i])),
      kod: guru.lantikan[i]?.kod || "",
      jawatan: b.jumpa ? b.jawatan : guru.lantikan[i]?.jawatan,
      pemberat: b.pemberat,
    })),
    jumlahBeban: beban.jumlahBeban,
    jumlahLantikan: beban.bilanganLantikan,
    penandatangan: maklumatSekolah.penandatangan || "Pengetua",
    jawatanPenandatangan: maklumatSekolah.jawatanPenandatangan || "Pengetua",
    bagiPihak: maklumatSekolah.bagiPihak || "",
  };
}

// Saiz kertas yang disokong (lebar × tinggi dalam mm).
export const SAIZ_KERTAS = {
  A4: { label: "A4 (210 × 297 mm)", w: 210, h: 297 },
  F4: { label: "F4 / Folio (210 × 330 mm)", w: 210, h: 330 },
  Letter: { label: "Letter (216 × 279 mm)", w: 215.9, h: 279.4 },
  Legal: { label: "Legal (216 × 356 mm)", w: 215.9, h: 355.6 },
  A5: { label: "A5 (148 × 210 mm)", w: 148, h: 210 },
};
const saizKertas = (k) => SAIZ_KERTAS[k] || SAIZ_KERTAS.A4;

// Margin muka surat (mm). Ruang bawah juga memuatkan nombor muka surat.
const MARGIN = { atas: 16, sisi: 20, bawah: 12 };

// Render HTML sedia cetak mengikut format memograf. No. K/P dan No. Gaji tidak dicetak.
// Surat hanya memaparkan Bil., Jawatankuasa/Program dan Jawatan — nilai pemberat tidak pernah dipaparkan.
// HTML ini ialah aliran berterusan; panggil paginasiSurat() selepas ia dimuatkan untuk
// membahagikannya kepada muka surat (nombor rujukan + nombor muka surat setiap guru).
export function suratHTML(data, { saiz = "A4" } = {}) {
  const k = saizKertas(saiz);

  const baris = data.lantikan.map((l) => `
      <tr>
        <td class="t">${l.bil}.</td>
        <td>${l.kod ? `<span class="kod">${escapeHtml(l.kod)}</span> ` : ""}${escapeHtml(l.jk)}</td>
        <td>${escapeHtml(l.jawatan)}</td>
      </tr>`).join("");

  const sesi = data.sesi ? ` bagi Sesi ${escapeHtml(data.sesi)}` : "";
  const kuatKuasa = data.berkuatKuasa ? ` berkuat kuasa mulai ${escapeHtml(data.berkuatKuasa)}` : "";
  const bil = data.lantikan.length;

  return `<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8">
<title>${escapeHtml(data.tajuk)} — ${escapeHtml(data.guru.nama)}</title>
<style>
  @page{size:${k.w}mm ${k.h}mm;margin:${MARGIN.atas}mm ${MARGIN.sisi}mm ${MARGIN.bawah}mm ${MARGIN.sisi}mm}
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#000;line-height:1.3;background:#fff}
  .surat{max-width:178mm;margin:0 auto;padding:12mm 10mm 10mm}
  @media print{.surat{max-width:none;margin:0;padding:0}}
  p{margin:0 0 8pt;text-align:justify}

  /* Kepala memograf */
  .kepala{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2.25pt solid #000;padding:0 2pt 0 0}
  .kepala .mara{font-family:"Times New Roman",Times,serif;font-weight:bold;font-size:28pt;line-height:1;letter-spacing:.5pt;padding-bottom:3pt}
  .kepala .memograf{font-family:"Times New Roman",Times,serif;font-size:11pt;padding-bottom:3pt}

  /* Jadual rujukan */
  table.rujukan{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 14pt}
  table.rujukan td{border:0;padding:3pt 5pt;vertical-align:top;font-size:11pt}
  table.rujukan tr{border-bottom:.75pt solid #000}
  table.rujukan .bil{border-left:.75pt solid #000}
  table.rujukan tr.ruj td{border-left:.75pt solid #000;text-align:center;height:36pt}
  table.rujukan tr.ruj td:first-child{border-left:0}
  table.rujukan tr.ruj .nilai{display:block;margin-top:8pt;white-space:pre-wrap;overflow-wrap:anywhere}
  table.rujukan tr.ruj .nilai.dua{margin-top:0;white-space:normal}
  table.rujukan .lbl{display:inline-block;min-width:92pt}

  h1{font-size:11pt;font-weight:bold;text-transform:uppercase;margin:0 0 12pt;text-align:left}

  /* Jadual lantikan */
  table.lantikan{width:100%;border-collapse:collapse;margin:2pt 0 10pt;font-size:10.5pt}
  table.lantikan th,table.lantikan td{border:.75pt solid #000;padding:3pt 6pt;vertical-align:top}
  table.lantikan th{background:#eaeaea;text-align:left;font-weight:bold}
  table.lantikan .t{text-align:center}
  table.lantikan .kod{font-weight:bold}

  .cogan{margin:8pt 0 8pt;font-weight:bold}
  .cogan div{margin:0}
  .ttd{margin-top:8pt}
  .ttd .ruang{height:24pt}
  .ttd .nama{font-weight:bold;text-transform:uppercase}
  .ttd div{line-height:1.3}
  .kaki{text-align:center;margin-top:8pt}
  .kaki img{width:18mm;height:18mm;display:block;margin:0 auto 1pt}
  .kaki .amanah{font-size:11pt}
  .janaan{font-style:italic;font-size:9.5pt;margin:8pt 0 0}

  /* Cetakan: baris jadual tidak dipotong separuh, dan pengakhiran surat (perenggan
     akhir hingga kaki) dikekalkan sebagai satu blok. Garis panduan surat rasmi:
     jangan biarkan muka surat terakhir mengandungi tandatangan sahaja — jika blok
     tidak muat, perenggan akhir turut berpindah bersama tandatangan. */
  table.lantikan tr{break-inside:avoid;page-break-inside:avoid}
  .penutup{break-inside:avoid;page-break-inside:avoid}

  /* Muka surat hasil paginasiSurat() */
  .halaman{position:relative;display:flex;flex-direction:column;overflow:hidden;background:#fff;
    padding:${MARGIN.atas}mm ${MARGIN.sisi}mm 0;break-after:page;page-break-after:always}
  .halaman:last-child{break-after:auto;page-break-after:auto}
  .hal-rujukan{margin:0 0 12pt}
  .hal-isi{flex:1 1 auto;min-height:0}
  .hal-kaki{flex:0 0 ${MARGIN.bawah}mm;display:flex;align-items:center;justify-content:center;font-size:10pt}
  @media screen{
    html.berhalaman body{background:#d6d6d6;padding:6mm 0}
    html.berhalaman .halaman{margin:0 auto 6mm;box-shadow:0 1px 4px rgba(0,0,0,.25)}
  }
</style></head><body>
<div class="surat" data-rujukan="${escapeHtml(data.rujukan)}">
  <div class="kepala"><span class="mara">mara</span><span class="memograf">memograf</span></div>
  <table class="rujukan">
    <colgroup><col style="width:31%"><col style="width:26%"><col style="width:11%"><col style="width:13%"><col style="width:19%"></colgroup>
    <tr><td colspan="5"><span class="lbl">Kepada</span>: <strong>${escapeHtml(data.guru.nama)}</strong>${data.guru.jawatan ? `, ${escapeHtml(data.guru.jawatan)}` : ""}</td></tr>
    <tr><td colspan="5"><span class="lbl">Daripada</span>: ${escapeHtml(data.daripada)}</td></tr>
    <tr><td colspan="3"><span class="lbl">Salinan Kepada</span>: ${escapeHtml(data.salinan)}</td><td colspan="2" class="bil">Bilangan</td></tr>
    <tr class="ruj">
      <td>Rujuk Kami<span class="nilai">${escapeHtml(data.rujukan)}</span></td>
      <td>Tarikh<span class="nilai dua">${escapeHtml(data.tarikhMasihi)}<br>${escapeHtml(data.tarikhHijrah)}</span></td>
      <td colspan="2">Rujuk Tuan</td>
      <td>Tarikh</td>
    </tr>
  </table>

  <h1>${escapeHtml(data.tajuk)}</h1>

  <p>Dengan segala hormatnya perkara di atas adalah dirujuk.</p>
  <p class="ikut">Sukacita dimaklumkan bahawa tuan/puan telah dilantik untuk memegang jawatan dalam ${bil === 1 ? "jawatankuasa" : `${bil} jawatankuasa`} berikut${sesi}${kuatKuasa}:</p>
  <table class="lantikan">
    <thead><tr><th class="t" style="width:32px">Bil.</th><th>Jawatankuasa / Program</th><th style="width:30%">Jawatan</th></tr></thead>
    <tbody>${baris}</tbody>
  </table>
  <div class="penutup">
  <p>Segala kerjasama dan perhatian daripada pihak tuan/puan dalam menjayakan tanggungjawab ini amatlah dihargai dan didahului dengan ucapan terima kasih.</p>
  <p>Sekian.</p>

  <div class="cogan">
    <div>&ldquo;MALAYSIA MADANI&rdquo;</div>
    <div>&ldquo;BERKHIDMAT UNTUK NEGARA&rdquo;</div>
    <div>&ldquo;LUAR BANDAR SEJAHTERA&rdquo;</div>
  </div>

  <div class="ttd">
    <div>Saya yang menjalankan amanah,</div>
    <div class="ruang"></div>
    <div class="nama">${escapeHtml(data.penandatangan)}</div>
    <div>${escapeHtml(data.jawatanPenandatangan)}</div>
    ${data.bagiPihak ? `<div>b.p. ${escapeHtml(data.bagiPihak)}</div>` : ""}
    <div>${escapeHtml(data.sekolah)}</div>
    <div>${escapeHtml(data.negeri)}</div>
  </div>
  <p class="janaan">Surat ini adalah cetakan komputer dan tidak memerlukan tandatangan.</p>

  <div class="kaki">
    <img src="${LOGO_KAKI}" alt="MARA 60 Tahun, Menjunjung Amanah">
    <div class="amanah">&ldquo;Amanah Rakyat&rdquo;</div>
  </div>
  </div>
</div>
</body></html>`;
}

// Bahagikan setiap .surat dalam dokumen kepada muka surat bersaiz tetap.
// - Nombor muka surat bermula semula bagi setiap surat (setiap guru) dan dicetak di
//   tengah bawah mulai muka surat 2.
// - Nombor rujukan surat dicetak di atas sebelah kiri mulai muka surat 2.
// - Baris jadual tidak dipotong; pengepala jadual diulang di muka surat baharu.
// - Blok .penutup (perenggan akhir hingga kaki surat) tidak pernah dipisahkan.
// Dijalankan daripada app (bukan skrip dalam surat) kerana CSP menyekat skrip sebaris.
export function paginasiSurat(doc, saiz = "A4") {
  const k = saizKertas(saiz);
  const senarai = [...doc.querySelectorAll(".surat")];
  if (!senarai.length) return 0;

  const gaya = doc.createElement("style");
  // Tinggi dikurangkan sedikit supaya pembundaran tidak mencipta muka surat kosong.
  gaya.textContent = `@page{size:${k.w}mm ${k.h}mm;margin:0}
    .halaman{width:${k.w}mm;height:${k.h - 0.5}mm}`;
  doc.head.appendChild(gaya);
  doc.documentElement.classList.add("berhalaman");

  const bekas = doc.createElement("div");
  bekas.className = "semua-halaman";
  doc.body.appendChild(bekas);

  let jumlah = 0;
  for (const surat of senarai) jumlah += paginasiSatu(doc, surat, bekas);
  doc.body.replaceChildren(bekas);
  return jumlah;
}

function paginasiSatu(doc, surat, bekas) {
  const rujukan = surat.dataset.rujukan || "";
  const halaman = [];

  const halamanBaru = () => {
    const hal = doc.createElement("div");
    hal.className = "halaman";
    if (halaman.length) {
      const r = doc.createElement("div");
      r.className = "hal-rujukan";
      r.textContent = rujukan;
      hal.appendChild(r);
    }
    const isi = doc.createElement("div");
    isi.className = "hal-isi";
    const kaki = doc.createElement("div");
    kaki.className = "hal-kaki";
    hal.append(isi, kaki);
    bekas.appendChild(hal);
    halaman.push(hal);
    return isi;
  };

  // Melimpah jika unsur terakhir melepasi bawah kawasan isi (margin bawah diabaikan).
  const limpah = (isi) => {
    const akhir = isi.lastElementChild;
    if (!akhir) return false;
    return akhir.getBoundingClientRect().bottom > isi.getBoundingClientRect().bottom + 0.5;
  };

  // Pindahkan unsur bertanda .ikut (cth. ayat pengenalan jadual) yang berada di hujung
  // muka surat lama ke muka surat baharu supaya ia tidak tertinggal bersendirian.
  const bawaIkut = (lama, baru) => {
    const bawa = [];
    while (lama.children.length > 1 && lama.lastElementChild.classList.contains("ikut")) {
      const el = lama.lastElementChild;
      el.remove();
      bawa.unshift(el);
    }
    baru.prepend(...bawa);
  };

  const jadualBaru = (sumber, isi) => {
    const t = sumber.cloneNode(false);
    if (sumber.tHead) t.appendChild(sumber.tHead.cloneNode(true));
    const tb = doc.createElement("tbody");
    t.appendChild(tb);
    isi.appendChild(t);
    return { sumber, t, tb };
  };

  let isi = halamanBaru();
  for (const el of [...surat.children]) {
    if (el.matches("table.lantikan")) {
      let j = jadualBaru(el, isi);
      for (const tr of [...el.tBodies[0].rows]) {
        j.tb.appendChild(tr);
        if (!limpah(isi)) continue;
        tr.remove();
        const lama = isi;
        isi = halamanBaru();
        if (!j.tb.rows.length) {
          j.t.remove();
          bawaIkut(lama, isi);
        }
        j = jadualBaru(el, isi);
        j.tb.appendChild(tr);
      }
      continue;
    }
    isi.appendChild(el);
    if (limpah(isi) && isi.children.length > 1) {
      el.remove();
      const lama = isi;
      isi = halamanBaru();
      bawaIkut(lama, isi);
      isi.appendChild(el);
    }
  }
  surat.remove();

  if (halaman.length > 1) {
    halaman.forEach((hal, i) => {
      if (i) hal.querySelector(".hal-kaki").textContent = String(i + 1);
    });
  }
  return halaman.length;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export default { dataSurat, suratHTML, unitKokurikulum, namaJkDenganUnit, paginasiSurat, SAIZ_KERTAS, tarikhMasihi, tarikhPanjang, tarikhHijrah };
