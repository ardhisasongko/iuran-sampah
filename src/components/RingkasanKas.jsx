import { useMemo, useState, memo } from 'react';
import {
  formatRupiah,
  bulanList,
  isBayar,
  IURAN_AMOUNT,
  KONFIRMASI_WA,
  KONF_NAMA_KEY,
  TAHUN,
} from '../data/wargaData';
import './RingkasanKas.css';

// Empat kartu statistik + kartu progres kelunasan + kartu "Bulan Ini" +
// kartu konfirmasi. Angka uang tahunan hanya muncul di sini (tidak
// diulang di bawah).
const formatAngka = (n) => n.toLocaleString('id-ID');

function RingkasanKas({ wargaList, payments }) {
  // Nama konfirmasi dipilih dari daftar warga resmi (bukan ketik bebas)
  // supaya ejaannya selalu sama dengan tabel; nama terakhir diingat di HP
  // warga sendiri untuk bulan berikutnya.
  const [namaKonf, setNamaKonf] = useState(() => {
    try {
      return localStorage.getItem(KONF_NAMA_KEY) || '';
    } catch {
      return '';
    }
  });
  const [jumlahKonf, setJumlahKonf] = useState('');
  const [konfKurang, setKonfKurang] = useState('');
  const [saranBuka, setSaranBuka] = useState(false);
  const saranNama = useMemo(() => {
    const q = namaKonf.trim().toLowerCase();
    if (!q) return [];
    return wargaList
      .filter((w) => w.nama.toLowerCase().includes(q))
      .slice(0, 6);
  }, [namaKonf, wargaList]);
  const pilihNama = (nama) => {
    setNamaKonf(nama);
    setSaranBuka(false);
    try {
      localStorage.setItem(KONF_NAMA_KEY, nama);
    } catch {
      /* abaikan */
    }
  };
  const tautanKonfirmasi = (namaResmi, jumlah) => {
    const teks =
      `Assalamu'alaikum, saya ${namaResmi}. ` +
      `Sudah bayar iuran sampah sebesar ${formatRupiah(jumlah)}. ` +
      'Mohon dicek, terima kasih.';
    return `https://wa.me/${KONFIRMASI_WA.nomor}?text=${encodeURIComponent(teks)}`;
  };
  const klikKonfirmasi = (e) => {
    const jumlah = parseInt(jumlahKonf.replace(/\D/g, ''), 10) || 0;
    const cocok = wargaList.find(
      (w) => w.nama.toLowerCase() === namaKonf.trim().toLowerCase(),
    );
    if (!cocok) {
      e.preventDefault();
      setKonfKurang('Pilih nama warga dari daftar yang muncul');
      return;
    }
    if (jumlah <= 0) {
      e.preventDefault();
      setKonfKurang('Isi jumlah pembayaran dulu');
      return;
    }
    setKonfKurang('');
    pilihNama(cocok.nama);
    e.currentTarget.href = tautanKonfirmasi(cocok.nama, jumlah);
  };

  // Total pemasukan dihitung dari sel pembayaran warga (BUKAN dari baris
  // "Total" di Sheet — baris itu terbukti tidak cocok dengan isi selnya)
  const totalPemasukan = useMemo(
    () =>
      wargaList.reduce(
        (s, w) =>
          s +
          bulanList.reduce(
            (sw, b) => sw + (payments[w.id]?.[b]?.jumlah || 0),
            0,
          ),
        0,
      ),
    [wargaList, payments],
  );

  // Statistik transaksi: hitung sel bulan yang sudah bayar untuk bulan
  // Januari s/d bulan berjalan (sesudah Desember berarti semua 12 bulan)
  const statistik = useMemo(() => {
    const idxIni = new Date().getMonth();
    const bulanBerjalan = bulanList.slice(0, idxIni + 1);
    let sudah = 0;
    wargaList.forEach((w) => {
      bulanBerjalan.forEach((b) => {
        if (isBayar(payments[w.id]?.[b])) sudah++;
      });
    });
    const totalSel = wargaList.length * bulanBerjalan.length;
    return {
      sudah,
      belum: totalSel - sudah,
      persen: totalSel > 0 ? Math.round((sudah / totalSel) * 100) : 0,
      labelRentang: `${bulanList[0]} – ${bulanBerjalan[bulanBerjalan.length - 1]} ${TAHUN}`,
    };
  }, [wargaList, payments]);

  const bulanIni = useMemo(() => {
    const now = new Date();
    const namaBulan = bulanList[now.getMonth()];
    let bayar = 0;
    let total = 0;
    wargaList.forEach((w) => {
      const p = payments[w.id]?.[namaBulan];
      if (isBayar(p)) {
        bayar++;
        total += p.jumlah || 0;
      }
    });
    return {
      namaBulan,
      bayar,
      total,
      jumlahWarga: wargaList.length,
      totalTagihan: wargaList.length * IURAN_AMOUNT,
    };
  }, [wargaList, payments]);

  return (
    <>
      <div className='gridstat'>
        <div className='stat'>
          <div className='stat-ic ic-total'>💰</div>
          <div className='stat-teks'>
            <div className='stat-lb'>Total Pemasukan</div>
            <div className='stat-vl'>{formatRupiah(totalPemasukan)}</div>
          </div>
        </div>
        <div className='stat'>
          <div className='stat-ic ic-sudah'>✅</div>
          <div className='stat-teks'>
            <div className='stat-lb'>Sudah Bayar</div>
            <div className='stat-vl'>
              {formatAngka(statistik.sudah)}{' '}
              <span className='stat-unit'>transaksi</span>
            </div>
          </div>
        </div>
        <div className='stat'>
          <div className='stat-ic ic-belum'>⏳</div>
          <div className='stat-teks'>
            <div className='stat-lb'>Belum Bayar</div>
            <div className='stat-vl'>
              {formatAngka(statistik.belum)}{' '}
              <span className='stat-unit'>transaksi</span>
            </div>
          </div>
        </div>
        <div className='stat'>
          <div className='stat-ic ic-persen'>📊</div>
          <div className='stat-teks'>
            <div className='stat-lb'>Persentase Lunas</div>
            <div className='stat-vl'>{statistik.persen}%</div>
          </div>
        </div>
      </div>

      <div className='kartu-progres'>
        <div className='progres-lb'>Kelunasan {statistik.labelRentang}</div>
        <div className='progres-bar'>
          <i style={{ width: `${statistik.persen}%` }}></i>
        </div>
      </div>

      <div className='kartu-bulan-ini'>
        <div className='bulan-ini-label'>
          📅 Bulan Ini — {bulanIni.namaBulan} {TAHUN}
        </div>
        <div className='bulan-ini-value'>
          {formatRupiah(bulanIni.total)}{' '}
          <span className='bulan-ini-terkumpul'>terkumpul</span>
        </div>
        <div className='bulan-ini-bar'>
          <i
            style={{
              width: `${
                bulanIni.jumlahWarga > 0
                  ? Math.max((bulanIni.bayar / bulanIni.jumlahWarga) * 100, 2)
                  : 0
              }%`,
            }}
          ></i>
        </div>
        <div className='bulan-ini-sub'>
          {bulanIni.bayar} dari {bulanIni.jumlahWarga} warga sudah bayar ·
          Total tagihan bulan ini {formatRupiah(bulanIni.totalTagihan)}
        </div>
      </div>

      <div className='kartu-konfirmasi'>
        <div className='konf-judul'>✅ Sudah Bayar? Konfirmasi di Sini</div>
        <div className='konf-nama-wrap'>
          <input
            className='konf-input'
            type='text'
            placeholder='Nama warga'
            value={namaKonf}
            autoComplete='off'
            onFocus={() => setSaranBuka(true)}
            onBlur={() => setTimeout(() => setSaranBuka(false), 150)}
            onChange={(e) => {
              setNamaKonf(e.target.value);
              setSaranBuka(true);
            }}
          />
          {saranBuka && saranNama.length > 0 && (
            <div className='konf-saran'>
              {saranNama.map((w) => (
                <button
                  type='button'
                  key={w.id}
                  className='konf-saran-item'
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pilihNama(w.nama);
                  }}
                >
                  {w.nama}
                </button>
              ))}
            </div>
          )}
        </div>
        <input
          className='konf-input'
          type='text'
          inputMode='numeric'
          placeholder='Jumlah dibayar (Rp)'
          value={jumlahKonf}
          onChange={(e) => {
            const angka = e.target.value.replace(/\D/g, '');
            setJumlahKonf(angka ? Number(angka).toLocaleString('id-ID') : '');
          }}
        />
        {konfKurang && <div className='konf-kurang'>{konfKurang}</div>}
        <a
          className='konf-btn'
          href='#'
          target='_blank'
          rel='noreferrer'
          onClick={klikKonfirmasi}
        >
          💬 Konfirmasi ke {KONFIRMASI_WA.peran}
        </a>
      </div>
    </>
  );
}

export default memo(RingkasanKas);
