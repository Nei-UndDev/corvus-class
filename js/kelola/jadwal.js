// Panel Kelola → Jadwal: jadwal mingguan, jadwal satu kali, dan pindah jadwal
import { db } from "../supabase.js";
import { esc, ok, say, empty, fmtD, hhmm, pesanError, errorCard } from "../ui.js";
import { HARI } from "../data.js";

const TIPE = { mingguan: "Mingguan", sekali: "Satu kali", pindah: "Pindah jadwal" };

export async function jadwalPanel(el, ctx, m) {
  let tipe = "mingguan";
  async function load() {
    el.innerHTML = '<div class="sk"></div>';
    let rows;
    try { rows = ok(await db.from("jadwal").select("id, hari, tanggal_spesifik, jam_mulai, jam_selesai, ruangan, is_reschedule").eq("matkul_id", m.id).order("jam_mulai")); }
    catch (e) { el.innerHTML = errorCard(e); return; }
    const when = (r) => (r.tanggal_spesifik ? fmtD(r.tanggal_spesifik) : r.hari);
    el.innerHTML = `<form class="card pad" id="f" novalidate><h2>Jadwal baru</h2>
        <div class="seg tabs" role="group" aria-label="Jenis jadwal" style="margin-top:12px">${Object.entries(TIPE).map(([k, v]) => `<button type="button" data-tipe="${k}" aria-pressed="${k === tipe}">${v}</button>`).join("")}</div>
        ${tipe === "mingguan" ? `<label>Hari<select name="hari">${HARI.map((h) => `<option>${h}</option>`).join("")}</select></label>` : `<label>Tanggal<input name="tgl" type="date" required></label>`}
        <div class="form-row"><label>Mulai<input name="mulai" type="time" required></label><label>Selesai<input name="selesai" type="time" required></label></div>
        <label>Ruangan<input name="ruang" maxlength="40"></label>
        <p class="note" id="msg" hidden></p><button class="btn" type="submit">Tambah jadwal</button></form>
      <div class="sec-head" style="margin-top:32px"><h2>Jadwal ${esc(m.nama)}</h2><span class="meta">${rows.length} jadwal</span></div>
      ${rows.length ? `<div class="card list">${rows.map((r) => `<div class="row"><div class="grow"><div class="t">${esc(when(r))}, ${hhmm(r.jam_mulai)}–${hhmm(r.jam_selesai)}</div><div class="muted">${esc(r.ruangan || "Tanpa ruangan")}</div></div>${r.is_reschedule ? '<span class="tag alert">Pindah jadwal</span>' : ""}<button class="btn quiet" type="button" data-del="${r.id}" aria-label="Hapus jadwal">Hapus</button></div>`).join("")}</div>` : empty("Belum ada jadwal", "Tambahkan lewat formulir di atas")}`;
  }
  el.onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), msg = el.querySelector("#msg");
    if (!f.mulai || !f.selesai) return say(msg, "Jam mulai dan selesai wajib diisi");
    if (f.selesai <= f.mulai) return say(msg, "Jam selesai harus setelah jam mulai");
    if (tipe !== "mingguan" && !f.tgl) return say(msg, "Pilih tanggalnya");
    const { error } = await db.from("jadwal").insert({ matkul_id: m.id, hari: tipe === "mingguan" ? f.hari : null, tanggal_spesifik: tipe === "mingguan" ? null : f.tgl, jam_mulai: f.mulai, jam_selesai: f.selesai, ruangan: f.ruang.trim() || null, is_reschedule: tipe === "pindah", updated_by: ctx.user.id });
    if (error) return say(msg, "Gagal menambah. " + pesanError(error));
    load();
  };
  el.onclick = async (e) => {
    const t = e.target.closest("[data-tipe]");
    if (t) { tipe = t.dataset.tipe; return load(); }
    const b = e.target.closest("[data-del]");
    if (!b || !confirm("Hapus jadwal ini?")) return;
    b.disabled = true;
    const { error } = await db.from("jadwal").delete().eq("id", b.dataset.del);
    if (error) { alert("Gagal menghapus. " + pesanError(error)); b.disabled = false; return; }
    load();
  };
  load();
}
