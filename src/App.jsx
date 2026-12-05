import { useCallback, useEffect, useMemo, useState } from 'react';
import PaymentTable from './components/PaymentTable';
import RingkasanKas from './components/RingkasanKas';
import StatistikBulan from './components/StatistikBulan';
import { fetchSheetData } from './data/googleSheets';
import {
  bulanList,
  formatRupiah,
  formatRupiahRingkas,
  IURAN_AMOUNT,
  isBayar,
  TAHUN,
} from './data/wargaData';
import './App.css';

const formatWaktu = (d) => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${hh}.${mm}`;
};

function App() {
  const [wargaList, setWargaList] = useState([]);
  const [payments, setPayments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { wargaData, paymentData } = await fetchSheetData();
      setWargaList(wargaData);
      setPayments(paymentData);
      setLastUpdate(formatWaktu(new Date()));
    } catch (err) {
      // Jujur: tampilkan kesalahan, JANGAN tampilkan data contoh/palsu
      setError(
        err?.message ||
          'Gagal memuat data. Periksa koneksi internet lalu coba lagi.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const bulanIni = bulanList[new Date().getMonth()];

  const wargaTampil = useMemo(
    () =>
      wargaList.filter((warga) =>
        warga.nama.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [wargaList, searchTerm],
  );

  // Jawaban langsung bila pencarian menghasilkan tepat satu warga
  const jawaban = useMemo(() => {
    if (!searchTerm.trim() || wargaTampil.length !== 1) return null;
    const w = wargaTampil[0];
    const total = bulanList.reduce((s, b) => {
      const p = payments[w.id]?.[b];
      return isBayar(p) ? s + p.jumlah : s;
    }, 0);
    const kurang = bulanList.filter((b) => !isBayar(payments[w.id]?.[b]));
    if (kurang.length === 0) {
      return {
        nama: w.nama,
        lunas: true,
        utama: 'Lunas semua bulan',
        sub: `Total terbayar tahun ini: ${formatRupiah(total)}`,
      };
    }
    return {
      nama: w.nama,
      lunas: false,
      utama: `Kurang ${kurang.length} bulan — ${kurang.join(', ')} belum bayar`,
      sub: `Total terbayar tahun ini: ${formatRupiah(total)}`,
    };
  }, [searchTerm, wargaTampil, payments]);

  const teksBagikan = useMemo(() => {
    let bayar = 0;
    let terkumpul = 0;
    wargaList.forEach((w) => {
      const p = payments[w.id]?.[bulanIni];
      if (isBayar(p)) {
        bayar++;
        terkumpul += p.jumlah || 0;
      }
    });
    const totalTagihan = wargaList.length * IURAN_AMOUNT;
    const belum = wargaList.length - bayar;
    const baris = [
      `🗑️ *Iuran Sampah RT 05/01 — Kp. Ciletuh*`,
      '',
      `📅 *Penagihan Bulan ${bulanIni} ${TAHUN}*`,
      `Sudah bayar: ${bayar} warga`,
      `Terkumpul: *${formatRupiahRingkas(terkumpul)}*`,
      `Total tagihan bulan ini: ${formatRupiahRingkas(totalTagihan)}`,
      `Belum bayar: ${belum} warga (${formatRupiahRingkas(totalTagihan - terkumpul)})`,
      '',
      'Lihat lengkapnya di sini:',
      'https://iuran-sampah.pages.dev/?v=2',
    ];
    return baris.join('\n');
  }, [wargaList, payments, bulanIni]);

  return (
    <div className='app-container'>
      <header className='app-header'>
        <div className='header-banner'>
          <div className='logo-icon'>🗑️</div>
          <div className='logo-text'>
            <h1>Iuran Uang Sampah</h1>
            <p>Warga KP Ciletuh RT 05/01 · Tahun {TAHUN}</p>
          </div>
          <button
            className='btn-refresh'
            onClick={loadData}
            disabled={loading}
          >
            {loading ? '⏳' : '↻'} Perbarui
          </button>
        </div>
        {lastUpdate && (
          <div className='last-update'>Terakhir diperbarui: {lastUpdate}</div>
        )}
      </header>

      <main className='app-main'>
        {/* Loading State */}
        {loading && (
          <div className='loading-container'>
            <div className='loading-spinner'></div>
            <p>Memuat data iuran sampah...</p>
          </div>
        )}

        {/* Error State — jujur, tanpa data palsu */}
        {error && !loading && (
          <div className='error-container'>
            <div className='error-icon'>⚠️</div>
            <h3>Terjadi Kesalahan</h3>
            <p>{error}</p>
            <button className='btn-retry' onClick={loadData}>
              🔄 Coba Lagi
            </button>
          </div>
        )}

        {/* Data Loaded */}
        {!loading && !error && (
          <>
            <RingkasanKas wargaList={wargaList} payments={payments} />

            <div className='action-bar'>
              <div className='search-box'>
                <span className='search-icon'>🔍</span>
                <input
                  type='text'
                  placeholder='Cari nama warga...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    className='clear-search'
                    onClick={() => setSearchTerm('')}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {jawaban && (
              <div
                className={`jawaban-card ${jawaban.lunas ? 'jawaban-lunas' : ''}`}
              >
                <div className='jawaban-nama'>{jawaban.nama}</div>
                <div className='jawaban-utama'>{jawaban.utama}</div>
                {jawaban.sub && <div className='jawaban-sub'>{jawaban.sub}</div>}
              </div>
            )}

            <PaymentTable
              wargaList={wargaTampil}
              payments={payments}
              bulanIni={bulanIni}
            />

            <StatistikBulan wargaList={wargaList} payments={payments} />

            <a
              className='btn-bagikan'
              href={`https://wa.me/?text=${encodeURIComponent(teksBagikan)}`}
              target='_blank'
              rel='noreferrer'
            >
              📤 Bagikan Ringkasan ke Grup WA
            </a>
          </>
        )}
      </main>

      <footer className='app-footer'>
        <p>© {TAHUN} RT 05/01 KP Ciletuh - Sistem Iuran Uang Sampah</p>
      </footer>
    </div>
  );
}

export default App;
