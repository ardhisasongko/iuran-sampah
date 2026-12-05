import { bulanList } from './wargaData';

// URL CSV Google Sheets (sudah dipublikasikan) — SATU-SATUNYA sumber data.
// Berkas "DATA UANG SAMPAH" hanya punya satu tab tabel; tidak ada tab
// Log maupun Pengeluaran.
export const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ4YSpY_cqT9uGI4v2mUmEq3ssRA4bYepopPW83eawf8zoFJtexa3iAc_vTCtNjiLjbqYFtjOnjCUxG/pub?gid=1098928608&single=true&output=csv';

// ─── Parser CSV kecil (menangani tanda kutip & koma di dalam kutip) ──────────
export const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
};

// Helper: parse angka dari sel ("10,000" / "10.000" → 10000)
const parseNumber = (val) =>
  parseInt(String(val || '').replace(/[^\d]/g, ''), 10) || 0;

// ─── Parser data sheet utama ───────────────────────────────────────────────────
// ATURAN KERAS: sebuah baris adalah WARGA hanya bila sel "No"-nya angka
// murni. Baris lain — "Total Perbulan", "Total Uang Masuk", "Total uang
// Keluar", "Sisa Saldo", dan baris pembayar tanpa nomor — BUKAN warga dan
// tidak boleh ikut terhitung (di app lama baris-baris ini ikut terbaca
// sebagai warga sehingga totalnya membengkak).
export const parseSheetData = (data) => {
  let headerRowIndex = -1;
  let noColIndex = 0;
  let namaColIndex = 1;
  const bulanColIndexes = {};

  for (let i = 0; i < Math.min(data.length, 15); i++) {
    const row = data[i];
    if (!row) continue;
    const cells = row.map((c) =>
      String(c || '')
        .trim()
        .replace(/"/g, ''),
    );
    const namaIdx = cells.findIndex(
      (c) => c.toLowerCase().includes('nama') && c.toLowerCase().includes('warga'),
    );
    if (namaIdx === -1) continue;
    headerRowIndex = i;
    namaColIndex = namaIdx;
    cells.forEach((cell, j) => {
      if (cell.toLowerCase() === 'no' || cell.toLowerCase() === 'no.') {
        noColIndex = j;
      }
      bulanList.forEach((bulan) => {
        if (cell.toLowerCase() === bulan.toLowerCase()) {
          bulanColIndexes[bulan] = j;
        }
      });
    });
    break;
  }

  if (headerRowIndex === -1) {
    throw new Error('Format data di Google Sheets tidak dikenali.');
  }

  const wargaData = [];
  const paymentData = {};

  for (let i = headerRowIndex + 1; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;
    const noRaw = String(row[noColIndex] || '').trim();
    // Hanya baris bernomor murni yang merupakan warga
    if (!/^\d+$/.test(noRaw)) continue;
    const nama = String(row[namaColIndex] || '')
      .trim()
      .replace(/"/g, '');
    if (!nama) continue;

    const warga = { id: wargaData.length + 1, no: parseInt(noRaw, 10), nama };
    wargaData.push(warga);

    paymentData[warga.id] = {};
    bulanList.forEach((bulan) => {
      const colIndex = bulanColIndexes[bulan];
      const jumlah =
        colIndex !== undefined ? parseNumber(row[colIndex]) : 0;
      paymentData[warga.id][bulan] = { jumlah };
    });
  }

  return { wargaData, paymentData };
};

// ─── Fetch data dari Google Sheets ─────────────────────────────────────────────
// TIDAK ada data contoh/demo: bila gagal, lempar error supaya halaman
// menampilkan pesan kesalahan yang jujur + tombol Coba Lagi.
export const fetchSheetData = async () => {
  let response;
  try {
    response = await fetch(SHEET_CSV_URL, { cache: 'no-store' });
  } catch {
    throw new Error(
      'Gagal memuat data dari Google Sheets. Periksa koneksi internet lalu coba lagi.',
    );
  }
  if (!response.ok) {
    throw new Error(
      `Gagal memuat data dari Google Sheets (${response.status}).`,
    );
  }
  const csvText = await response.text();
  if (!csvText || csvText.length < 10) {
    throw new Error('Data dari Google Sheets kosong.');
  }
  const hasil = parseSheetData(parseCsv(csvText));
  if (hasil.wargaData.length === 0) {
    throw new Error('Tidak ada data warga yang terbaca dari Google Sheets.');
  }
  return hasil;
};
