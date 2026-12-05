import { useState, useEffect, useMemo, memo, useCallback } from 'react';
import { bulanList, formatRupiah, isBayar, TAHUN } from '../data/wargaData';
import './PaymentTable.css';

const MONTHS_PER_GROUP = 3;

const PaymentRow = memo(
  ({
    warga,
    isMobile,
    visibleBulan,
    payments,
    isBayarCell,
    getTotalPembayaranWarga,
  }) => {
    // Semua 12 bulan ditagih — tidak ada bulan libur di iuran sampah
    const kurangBulan = bulanList.filter(
      (b) => !isBayarCell(warga.id, b),
    ).length;

    return (
      <tr>
        <td className='sticky-col no-col'>{warga.no}</td>
        <td className='sticky-col nama-col'>
          <span className='nama-text'>{warga.nama}</span>
          {kurangBulan > 0 ? (
            <span className='kurang-note'>Kurang {kurangBulan} bulan</span>
          ) : (
            <span className='kurang-note lunas-note'>Lunas semua bulan</span>
          )}
        </td>
        {visibleBulan.map((bulan) => {
          const bayar = isBayarCell(warga.id, bulan);
          const jumlah = payments[warga.id]?.[bulan]?.jumlah || 0;
          return (
            <td
              key={bulan}
              className={`payment-cell ${bayar ? 'lunas' : 'belum-lunas'}`}
              title={bayar ? 'Sudah Lunas' : 'Belum Bayar'}
            >
              {isMobile ? (bayar ? '✓' : '—') : bayar ? formatRupiah(jumlah) : '-'}
            </td>
          );
        })}
        {/* Kolom Total hanya di layar lebar — di HP tabel mengikuti maket
            (No, Nama, 3 bulan) supaya muat tanpa geser */}
        {!isMobile && (
          <td className='total-cell'>
            {formatRupiah(getTotalPembayaranWarga(warga.id))}
          </td>
        )}
      </tr>
    );
  },
);

PaymentRow.displayName = 'PaymentRow';

function PaymentTable({ wargaList, payments, bulanIni = null }) {
  // Tabel selalu tampil seluruh warga di semua layar.
  // Di HP tabel langsung membuka kuartal bulan berjalan — warga tidak
  // perlu menekan-nekan dulu untuk melihat bulan ini.
  const [mobileGroupIndex, setMobileGroupIndex] = useState(() =>
    Math.floor(new Date().getMonth() / MONTHS_PER_GROUP),
  );
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 640);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const totalGroups = Math.ceil(bulanList.length / MONTHS_PER_GROUP);
  const visibleBulan = isMobile
    ? bulanList.slice(
        mobileGroupIndex * MONTHS_PER_GROUP,
        (mobileGroupIndex + 1) * MONTHS_PER_GROUP,
      )
    : bulanList;

  const isBayarCell = useCallback(
    (wargaId, bulan) => isBayar(payments[wargaId]?.[bulan]),
    [payments],
  );

  const getTotalPembayaranWarga = useMemo(
    () => (wargaId) =>
      bulanList.reduce((total, bulan) => {
        const p = payments[wargaId]?.[bulan];
        return isBayar(p) ? total + p.jumlah : total;
      }, 0),
    [payments],
  );

  const getTotalPembayaranBulan = useMemo(
    () => (bulan) =>
      wargaList.reduce((s, w) => s + (payments[w.id]?.[bulan]?.jumlah || 0), 0),
    [wargaList, payments],
  );

  const getTotalWargaBayarBulan = useMemo(
    () => (bulan) => wargaList.filter((w) => isBayarCell(w.id, bulan)).length,
    [wargaList, isBayarCell],
  );

  const grandTotal = useMemo(
    () =>
      wargaList.reduce(
        (total, warga) => total + getTotalPembayaranWarga(warga.id),
        0,
      ),
    [wargaList, getTotalPembayaranWarga],
  );

  return (
    <div className='payment-table-container'>
      {wargaList.length === 0 && (
        <div className='no-result'>Tidak ada warga yang cocok dicari.</div>
      )}

      {/* Tombol kuartal besar — hanya di HP */}
      {isMobile && wargaList.length > 0 && (
        <div className='quarter-nav'>
          {Array.from({ length: totalGroups }, (_, i) => {
            const first = bulanList[i * MONTHS_PER_GROUP];
            const last =
              bulanList[
                Math.min((i + 1) * MONTHS_PER_GROUP - 1, bulanList.length - 1)
              ];
            return (
              <button
                key={i}
                className={`quarter-btn ${i === mobileGroupIndex ? 'active' : ''}`}
                onClick={() => setMobileGroupIndex(i)}
              >
                {`${first.slice(0, 3)}–${last.slice(0, 3)}`.toUpperCase()}
              </button>
            );
          })}
        </div>
      )}

      {wargaList.length > 0 && (
        <div className='table-wrapper'>
          <table className='payment-table'>
            <thead>
              {isMobile ? (
                <tr>
                  <th className='sticky-col no-col'>No</th>
                  <th className='sticky-col nama-col'>Nama Warga</th>
                  {visibleBulan.map((bulan) => (
                    <th key={bulan} className='bulan-header'>
                      {bulan.slice(0, 3).toUpperCase()}
                      {bulan === bulanIni && (
                        <span className='ini-label'>Bulan Ini</span>
                      )}
                    </th>
                  ))}
                  {/* tanpa kolom Total di HP — lihat catatan di PaymentRow */}
                </tr>
              ) : (
                <>
                  <tr>
                    <th rowSpan='2' className='sticky-col no-col'>
                      No
                    </th>
                    <th rowSpan='2' className='sticky-col nama-col'>
                      Nama Warga
                    </th>
                    <th colSpan={visibleBulan.length} className='tahun-header'>
                      {TAHUN}
                    </th>
                    <th rowSpan='2' className='total-col'>
                      Total
                    </th>
                  </tr>
                  <tr>
                    {visibleBulan.map((bulan) => (
                      <th key={bulan} className='bulan-header'>
                        {bulan}
                        {bulan === bulanIni && (
                          <span className='ini-label'>Bulan Ini</span>
                        )}
                      </th>
                    ))}
                  </tr>
                </>
              )}
            </thead>
            <tbody>
              {wargaList.map((warga) => (
                <PaymentRow
                  key={warga.id}
                  warga={warga}
                  isMobile={isMobile}
                  visibleBulan={visibleBulan}
                  payments={payments}
                  isBayarCell={isBayarCell}
                  getTotalPembayaranWarga={getTotalPembayaranWarga}
                />
              ))}
            </tbody>
            <tfoot>
              <tr className='summary-row'>
                <td colSpan='2' className='sticky-col summary-label'>
                  Total Bayar
                </td>
                {visibleBulan.map((bulan) => (
                  <td key={bulan} className='summary-cell'>
                    {isMobile ? (
                      <div className='summary-count-mobile'>
                        {getTotalWargaBayarBulan(bulan)}
                        <span className='summary-count-label'>bayar</span>
                      </div>
                    ) : (
                      <>
                        <div className='summary-amount'>
                          {formatRupiah(getTotalPembayaranBulan(bulan))}
                        </div>
                        <div className='summary-count'>
                          {getTotalWargaBayarBulan(bulan)} warga
                        </div>
                      </>
                    )}
                  </td>
                ))}
                {!isMobile && (
                  <td className='grand-total'>{formatRupiah(grandTotal)}</td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

export default memo(PaymentTable);
