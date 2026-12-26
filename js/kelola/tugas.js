// Panel Kelola → Tugas: tambah dan hapus tugas satu mata kuliah
import { db } from "../supabase.js";
import { esc, ok, say, empty, fmtDT, pesanError, errorCard } from "../ui.js";

export async function tugasPanel(el, ctx, m) {
  async function load() {
    el.innerHTML = '<div class="sk"></div>';
    let rows;
    try { rows = ok(await db.from("tugas").select("id, judul, deadline").eq("matkul_id", m.id).order("deadline", { ascending: false })); }
    catch (e) { el.innerHTML = errorCard(e); return; }
    el.innerHTML = `<form class="card pad" id="f" novalidate><h2>Tugas baru</h2>
        <label>Judul<input name="judul" maxlength="120" required></label>
        <label>Deskripsi (opsional)<textarea name="desk" rows="3" maxlength="1000"></textarea></label>
        <label>Tenggat (WIB)<input name="dl" type="datetime-local" required></label>
        <p class="note" id="msg" hidden></p><button class="btn" type="submit">Tambah tugas</button></form>
      <div class="sec-head" style="margin-top:32px"><h2>Tugas ${esc(m.nama)}</h2><span class="meta">${rows.length} tugas</span></div>
      ${rows.length ? `<div class="card list">${rows.map((r) => `<div class="row"><div class="grow"><div class="t">${esc(r.judul)}</div><div class="muted">${fmtDT(r.deadline)}</div></div><button class="btn quiet" type="button" data-del="${r.id}" aria-label="Hapus ${esc(r.judul)}">Hapus</button></div>`).join("")}</div>` : empty("Belum ada tugas", "Tambahkan lewat formulir di atas")}`;
  }
  el.onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), msg = el.querySelector("#msg");
    if (!f.judul.trim() || !f.dl) return say(msg, "Judul dan tenggat wajib diisi");
    const { error } = await db.from("tugas").insert({ matkul_id: m.id, judul: f.judul.trim(), deskripsi: f.desk.trim() || null, deadline: new Date(f.dl + ":00+07:00").toISOString(), dibuat_oleh: ctx.user.id });
    if (error) return say(msg, "Gagal menambah. " + pesanError(error));
    load();
  };
  el.onclick = async (e) => {
    const b = e.target.closest("[data-del]");
    if (!b || !confirm("Hapus tugas ini? Status pengumpulan mahasiswa ikut terhapus.")) return;
    b.disabled = true;
    const { error } = await db.from("tugas").delete().eq("id", b.dataset.del);
    if (error) { alert("Gagal menghapus. " + pesanError(error)); b.disabled = false; return; }
    load();
  };
  load();
}
