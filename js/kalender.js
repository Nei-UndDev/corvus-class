// Kalender Akademik Unesa 2026/2027, SK B/2322/UN38.I/TU.00.02/2026 (6 Jan 2026).
// shortcut: data ditulis tangan untuk satu tahun akademik, pindah ke Supabase kalau admin perlu mengedit dari web.
// Tidak dimuat: alih jenjang (no. 1-6) dan yudisium/wisuda (tanpa tanggal).
const AGENDA_INTERNAL = new Set([
  "Persetujuan pindah/mutasi internal",
  "Unggah jadwal kuliah dan RPS",
  "Evaluasi status aktif mahasiswa",
  "Persetujuan cuti",
  "Pelaporan kontrak belajar",
  "Entry nilai (gasal)",
  "Entry nilai tugas akhir (gasal)",
  "Pelaporan kelulusan ke PDDIKTI (gasal)",
  "Entry nilai (genap)",
  "Entry nilai tugas akhir (genap)",
  "Pelaporan kelulusan ke PDDIKTI (genap)",
]);
export const KALENDER = [
  // Gasal
  ["Permohonan pindah/mutasi internal", "2026-07-01", "2026-07-21"],
  ["Persetujuan pindah/mutasi internal", "2026-07-15", "2026-07-30"],
  ["Pengajuan cuti", "2026-07-06", "2026-07-31"],
  ["Pembayaran UKT mahasiswa lama", "2026-07-06", "2026-07-31"],
  ["Batas akhir ujian TA/skripsi/tesis/disertasi", "2026-07-13"],
  ["Unggah jadwal kuliah dan RPS", "2026-08-01", "2026-08-08"],
  ["Evaluasi status aktif mahasiswa", "2026-08-14", "2026-08-18"],
  ["KRS mahasiswa lama", "2026-08-10", "2026-08-14"],
  ["Persetujuan cuti", "2026-07-06", "2026-07-31"],
  ["PKKMB", "2026-08-17", "2026-08-21"],
  ["KRS mahasiswa baru", "2026-08-19", "2026-08-21"],
  ["Masa kuliah gasal ke-1", "2026-08-24", "2026-10-09"],
  ["Pelaporan kontrak belajar", "2026-09-14"],
  ["Penilaian formatif (gasal)", "2026-10-12", "2026-10-16"],
  ["Masa kuliah gasal ke-2", "2026-10-19", "2026-12-04"],
  ["Minggu tenang (gasal)", "2026-12-07", "2026-12-11"],
  ["Penilaian sumatif (gasal)", "2026-12-14", "2026-12-24"],
  ["Entry nilai (gasal)", "2026-12-21", "2027-01-11"],
  ["Masa sanggah nilai (gasal)", "2027-01-12", "2027-01-18"],
  ["Entry nilai tugas akhir (gasal)", "2027-01-31"],
  ["Pelaporan kelulusan ke PDDIKTI (gasal)", "2027-01-31"],
  // Genap
  ["Permohonan pindah/mutasi internal", "2027-01-01", "2027-01-10"],
  ["Persetujuan pindah/mutasi internal", "2027-01-11", "2027-01-17"],
  ["Pengajuan cuti", "2027-01-14", "2027-01-31"],
  ["Pembayaran UKT mahasiswa lama", "2027-01-14", "2027-01-31"],
  ["Batas akhir ujian TA/skripsi/tesis/disertasi", "2027-01-22"],
  ["Unggah jadwal kuliah dan RPS", "2027-01-11", "2027-01-17"],
  ["Evaluasi status aktif mahasiswa", "2027-02-22", "2027-02-26"],
  ["KRS mahasiswa lama", "2027-01-25", "2027-01-29"],
  ["Persetujuan cuti", "2027-01-14", "2027-01-31"],
  ["Masa kuliah genap ke-1", "2027-02-01", "2027-03-26"],
  ["Pelaporan kontrak belajar", "2027-02-22"],
  ["Libur Idul Fitri", "2027-03-08", "2027-03-12"],
  ["Penilaian formatif (genap)", "2027-03-29", "2027-04-02"],
  ["Masa kuliah genap ke-2", "2027-04-05", "2027-05-21"],
  ["Minggu tenang (genap)", "2027-05-24", "2027-05-28"],
  ["Penilaian sumatif (genap)", "2027-05-31", "2027-06-11"],
  ["Entry nilai (genap)", "2027-06-12", "2027-06-29"],
  ["Masa sanggah nilai (genap)", "2027-06-30", "2027-07-06"],
  ["Entry nilai tugas akhir (genap)", "2027-07-31"],
  ["Pelaporan kelulusan ke PDDIKTI (genap)", "2027-07-31"],
].map(([nama, mulai, selesai = mulai]) => ({ nama, mulai, selesai }))
  .filter(({ nama }) => !AGENDA_INTERNAL.has(nama))
  .sort((a, b) => a.mulai.localeCompare(b.mulai));

// Tanggal ISO bisa dibandingkan langsung sebagai string.
export const agendaAkademik = (tgl) => ({
  aktif: KALENDER.filter((k) => k.mulai <= tgl && tgl <= k.selesai),
  berikut: KALENDER.filter((k) => k.mulai > tgl).slice(0, 3),
});

// Alasan kuliah rutin tidak berjalan pada tanggal ini, atau null kalau kuliah jalan / tanggal di luar kalender.
// Pekan penilaian formatif sengaja dianggap ada kuliah: lebih baik kelas tampil berlebih daripada hilang.
// shortcut: di luar rentang kalender (sebelum 1 Jul 2026 / setelah 31 Jul 2027) kelas selalu tampil, perbarui data tiap tahun akademik.
const LIBUR = /^(Minggu tenang|Penilaian sumatif|Libur)/;
export const alasanLibur = (tgl) => {
  if (tgl < KALENDER[0].mulai || tgl > KALENDER.reduce((m, k) => (k.selesai > m ? k.selesai : m), "")) return null;
  const libur = KALENDER.find((k) => LIBUR.test(k.nama) && k.mulai <= tgl && tgl <= k.selesai);
  if (libur) return libur.nama.replace(/ \(.*\)$/, "");
  const kuliah = KALENDER.some((k) => /^(Masa kuliah|Penilaian formatif)/.test(k.nama) && k.mulai <= tgl && tgl <= k.selesai);
  return kuliah ? null : "Libur antar semester";
};
