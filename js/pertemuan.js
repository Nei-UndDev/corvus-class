// Aturan pertemuan: tiap mata kuliah punya 16 slot per semester.
export const JUMLAH = 16;
export const SLOT = Array.from({ length: JUMLAH }, (_, i) => i + 1);

export const kosongPertama = (rows) => SLOT.find((n) => !rows.some((r) => r.pertemuan_ke === n)) ?? JUMLAH;
// Slot yang dibuka saat panel dimulai: pertemuan hari ini kalau ada, kalau tidak slot kosong pertama.
export const slotAwal = (rows, hariIni) => rows.find((r) => r.tanggal === hariIni)?.pertemuan_ke ?? kosongPertama(rows);
// Pertemuan lain yang sudah memakai tanggal ini (satu tanggal hanya boleh satu pertemuan per mata kuliah).
export const bentrok = (rows, k, tgl) => rows.find((r) => r.tanggal === tgl && r.pertemuan_ke !== k);
export const ringkasan = (rows) => {
  const tiada = rows.filter((r) => r.status === "ditiadakan").length;
  return { jalan: rows.length - tiada, tiada, belum: JUMLAH - rows.length };
};
