import { db } from "./supabase.js";
import { ok, TZ } from "./ui.js";
import { alasanLibur } from "./kalender.js";

export const todayName = new Date().toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long" }).replace(/^./, (c) => c.toUpperCase());
export const todayISO = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export const STATUS = { hadir: "Hadir", izin: "Izin", sakit: "Sakit", alpa: "Alpa" };

export const jadwalQ = (kelasId) => {
  const kelasFilter = kelasId
    ? `kelas_id.eq.${kelasId},kelas_id.is.null`
    : "kelas_id.is.null";
  return db.from("jadwal")
    .select("*, matkul!inner(nama, dosen_nama, kelas_id)")
    .or(kelasFilter, { foreignTable: "matkul" })
    .order("jam_mulai")
    .then(ok);
};
export const ujianQ = () => db.from("ujian")
  .select("*, matkul!inner(nama, kelas_id)")
  .order("tanggal")
  .order("jam_mulai")
  .then(ok);
export const tugasQ = async (uid) => {
  const [t, s] = await Promise.all([
    db.from("tugas").select("*, matkul(nama)").order("deadline").then(ok),
    db.from("tugas_status").select("tugas_id, status").eq("user_id", uid).then(ok),
  ]);
  const map = Object.fromEntries(s.map((x) => [x.tugas_id, x.status]));
  return t.map((x) => ({ ...x, status: map[x.id] || "belum" }));
};
export const absQ = async (uid) => {
  const rows = await db.from("absensi").select("status, keterangan, pertemuan(tanggal, pertemuan_ke, matkul(nama))").eq("user_id", uid).then(ok);
  return rows.sort((a, b) => (b.pertemuan?.tanggal || "").localeCompare(a.pertemuan?.tanggal || ""));
};
export const ulangTahunQ = () => db.rpc("ulang_tahun_hari_ini").then(ok).catch(() => []);
const liburHariIni = alasanLibur(todayISO);
export const isToday = (j) => (j.tanggal_spesifik ? j.tanggal_spesifik === todayISO : !liburHariIni && j.hari === todayName);
export const rekap = (rows) => {
  const c = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
  rows.forEach((r) => { c[r.status]++; });
  return { ...c, total: rows.length, persen: rows.length ? Math.round((c.hadir / rows.length) * 100) : null };
};
export const rel = (d) => {
  const h = Math.round((new Date(d) - Date.now()) / 36e5);
  if (h < 0) return -h < 24 ? "Telat" : `Telat ${Math.floor(-h / 24)} hari`;
  return h < 24 ? `${h} jam lagi` : `${Math.round(h / 24)} hari lagi`;
};
