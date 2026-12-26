// Tanggal ISO (YYYY-MM-DD) tanpa efek zona waktu.
export const geserTanggal = (tgl, jumlah) => {
  const d = new Date(`${tgl}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d.toISOString().slice(0, 10);
};
// Senin pada pekan yang memuat tanggal ini.
export const awalPekan = (tgl) => geserTanggal(tgl, -((new Date(`${tgl}T00:00:00Z`).getUTCDay() + 6) % 7));
