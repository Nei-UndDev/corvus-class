// Panel Admin → Mata kuliah: daftar mata kuliah per kelas dan MKWU bersama
import { db } from "../supabase.js";
import { esc, ok, say, empty, pesanError, errorCard } from "../ui.js";

export async function matkulPanel(el) {
  async function load() {
    el.innerHTML = '<div class="sk"></div>';
    let kelas, rows;
    try {
      [kelas, rows] = await Promise.all([
        db.from("kelas").select("id, nama").order("nama").then(ok),
        db.from("matkul").select("id, nama, dosen_nama, kelas_id").order("nama").then(ok),
      ]);
    } catch (e) { el.innerHTML = errorCard(e); return; }
    const shared = rows.find((m) => m.kelas_id === null);
    el.innerHTML = `<form class="card pad" id="f" novalidate><h2>Mata kuliah baru</h2>
        <label>Nama mata kuliah<input name="nama" maxlength="120" required></label>
        <div class="form-row"><label>Kelas<select name="kelas"><option value="">Pilih kelas</option>${kelas.map((k) => `<option value="${k.id}">${esc(k.nama)}</option>`).join("")}<option value="shared" ${shared ? "disabled" : ""}>MKWU · semua kelas</option></select></label>
        <label>Dosen (opsional)<input name="dosen" maxlength="120"></label></div>
        <p class="hint">MKWU hanya dibuat satu kali dan jadwalnya berlaku untuk semua kelas.</p>
        <p class="note" id="msg" hidden></p><button class="btn" type="submit">Tambah mata kuliah</button></form>
      ${kelas.map((k) => { const l = rows.filter((m) => m.kelas_id === k.id); return `<div class="sec-head" style="margin-top:32px"><h2>${esc(k.nama)}</h2><span class="meta">${l.length} mata kuliah</span></div>
        ${l.length ? `<div class="card list">${l.map((m) => `<div class="row"><div class="grow"><div class="t">${esc(m.nama)}</div><div class="muted">${esc(m.dosen_nama || "Dosen belum diisi")}</div></div></div>`).join("")}</div>` : empty("Belum ada mata kuliah", "Tambahkan lewat formulir di atas")}`; }).join("")}
      ${shared ? `<div class="sec-head" style="margin-top:32px"><h2>Mata kuliah bersama</h2><span class="meta">Semua kelas</span></div><div class="card list"><div class="row"><div class="grow"><div class="t">${esc(shared.nama)}</div><div class="muted">${esc(shared.dosen_nama || "Dosen belum diisi")}</div></div></div></div>` : ""}`;
  }
  el.onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), msg = el.querySelector("#msg");
    if (!f.nama.trim()) return say(msg, "Nama mata kuliah wajib diisi");
    if (!f.kelas) return say(msg, "Pilih kelas atau MKWU");
    const isMkwu = /^(mkwu|mata kuliah umum(?:\s*\(mkwu\))?)$/i.test(f.nama.trim());
    if (f.kelas === "shared" && !isMkwu)
      return say(msg, "Mata kuliah bersama hanya untuk MKWU");
    if (f.kelas !== "shared" && isMkwu)
      return say(msg, "MKWU harus dibuat sebagai mata kuliah bersama");
    const { error } = await db.from("matkul").insert({ nama: f.nama.trim(), kelas_id: f.kelas === "shared" ? null : f.kelas, dosen_nama: f.dosen.trim() || null });
    if (error) return say(msg, "Gagal menambah. " + pesanError(error));
    load();
  };
  el.onclick = null;
  el.oninput = null; el.onchange = null;
  load();
}
