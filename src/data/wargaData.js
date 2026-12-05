// Konstanta & helper Iuran Uang Sampah RT 05/01.
// Satu tahun saja (2026), semua 12 bulan ditagih — tidak ada bulan libur.

export const TAHUN = 2026;

export const bulanList = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const IURAN_AMOUNT = 10000;

// Tujuan konfirmasi pembayaran (tombol WhatsApp di web).
// Pak Dani (petugas) tidak punya WhatsApp — konfirmasi masuk ke nomor
// pemilik/admin (keputusan pemilik, 5 Desember 2026).
export const KONFIRMASI_WA = {
  peran: 'Admin',
  nomor: '6281298924977',
};

// Kunci localStorage: nama konfirmasi terakhir diingat di HP warga sendiri
export const KONF_NAMA_KEY = 'is_konf_nama';

// Helper: apakah pembayaran bulan ini dianggap sudah bayar
export const isBayar = (payment) => !!payment && payment.jumlah > 0;

// Helper function untuk format currency
export const formatRupiah = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format ringkas khusus pesan WhatsApp: angka bulat ditulis "Rp1,73 juta"
// atau "Rp20 ribu" — angka panjang seperti 1.730.000 dianggap WhatsApp
// sebagai nomor telepon dan tampil sebagai tautan, jadi harus dihindari
export const formatRupiahRingkas = (amount) => {
  const abs = Math.abs(amount);
  const depan = amount < 0 ? '−Rp' : 'Rp';
  if (abs >= 1000000 && abs % 1000 === 0) {
    const jt = (abs / 1000000)
      .toFixed(3)
      .replace(/0+$/, '')
      .replace(/\.$/, '')
      .replace('.', ',');
    return `${depan}${jt} juta`;
  }
  if (abs >= 1000 && abs % 1000 === 0) {
    return `${depan}${abs / 1000} ribu`;
  }
  return formatRupiah(amount);
};
