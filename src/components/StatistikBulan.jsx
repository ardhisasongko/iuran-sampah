import { useMemo, memo } from 'react';
import { bulanList, formatRupiah, isBayar } from '../data/wargaData';
import './StatistikBulan.css';

// Kartu "Statistik & Detail per Bulan": satu baris per bulan berisi
// jumlah warga yang sudah bayar + total rupiah bulan itu. Bulan berjalan
// ditandai khusus. Dihitung dari data warga penuh (bukan hasil pencarian).
function StatistikBulan({ wargaList, payments }) {
  const idxIni = new Date().getMonth();

  const perBulan = useMemo(
    () =>
      bulanList.map((bulan) => {
        let warga = 0;
        let total = 0;
        wargaList.forEach((w) => {
          const p = payments[w.id]?.[bulan];
          if (isBayar(p)) {
            warga++;
            total += p.jumlah || 0;
          }
        });
        return { bulan, warga, total };
      }),
    [wargaList, payments],
  );

  return (
    <div className='kartu-statistik'>
      <h2 className='statistik-judul'>📊 Statistik & Detail per Bulan</h2>
      <div className='statistik-detail'>
        {perBulan.map((row, i) => (
          <div
            key={row.bulan}
            className={`statistik-row ${i === idxIni ? 'ini' : ''}`}
          >
            <span className='statistik-bln'>
              {row.bulan}
              {i === idxIni && <span className='statistik-tag'>Bulan Ini</span>}
            </span>
            <span className='statistik-wrg'>{row.warga} warga</span>
            <span className='statistik-rp'>{formatRupiah(row.total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(StatistikBulan);
