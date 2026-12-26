// Panel Kelola → Ujian: input, koreksi, dan hapus jadwal ujian per mata kuliah.
import { db } from "../supabase.js";
import { esc, ok, say, empty, fmtD, hhmm, pesanError, errorCard } from "../ui.js";

const JENIS = ["UTS", "UAS", "Susulan", "Lainnya"];

export async function ujianPanel(el, ctx, m) {
  let rows = [], editId = null, notice = "";

  async function load() {
    el.innerHTML = '<div class="sk"></div>';
    try {
      rows = ok(await db.from("ujian").select("id, jenis, tanggal, jam_mulai, jam_selesai, ruangan, catatan").eq("matkul_id", m.id).order("tanggal").order("jam_mulai"));
    } catch (e) {
      el.innerHTML = errorCard(e);
      return;
    }
    draw();
  }

  function draw() {
    const editing = rows.find((r) => r.id === editId);
    const val = (key) => editing?.[key] ?? "";
    el.innerHTML = `<form class="card pad exam-form" id="exam-form" novalidate>
        <h2>${editing ? "Ubah jadwal ujian" : "Tambah jadwal ujian"}</h2>
        <p class="hint">Ujian pada tanggal ini akan menggantikan jadwal kuliah rutin untuk kelas yang terkait.</p>
        ${notice ? `<p class="note" role="status">${esc(notice)}</p>` : ""}
        <div class="form-row"><label>Jenis ujian<select name="jenis" required>${JENIS.map((j) => `<option value="${j}" ${val("jenis") === j ? "selected" : ""}>${j}</option>`).join("")}</select></label>
          <label>Tanggal<input name="tanggal" type="date" value="${esc(val("tanggal"))}" required></label></div>
        <div class="form-row"><label>Mulai<input name="mulai" type="time" value="${esc(hhmm(val("jam_mulai")))}" required></label>
          <label>Selesai<input name="selesai" type="time" value="${esc(hhmm(val("jam_selesai")))}" required></label></div>
        <label>Ruangan (opsional)<input name="ruangan" maxlength="80" value="${esc(val("ruangan"))}"></label>
        <label>Catatan (opsional)<textarea name="catatan" rows="2" maxlength="500">${esc(val("catatan"))}</textarea></label>
        <p class="note" id="exam-msg" role="alert" hidden></p>
        <div class="actions"><button class="btn" type="submit">${editing ? "Simpan perubahan" : "Tambah ujian"}</button>${editing ? '<button class="btn alt" type="button" data-cancel-edit>Batal</button>' : ""}</div>
      </form>
      <div class="sec-head" style="margin-top:32px"><h2>Jadwal ujian ${esc(m.nama)}</h2><span class="meta">${rows.length} jadwal</span></div>
      ${rows.length ? `<div class="card list">${rows.map((r) => `<div class="row exam-manage-row"><div class="grow"><div class="t">${esc(r.jenis)} · ${fmtD(r.tanggal)}</div><div class="muted">${hhmm(r.jam_mulai)}–${hhmm(r.jam_selesai)}${r.ruangan ? ` · ${esc(r.ruangan)}` : ""}</div>${r.catatan ? `<div class="muted">${esc(r.catatan)}</div>` : ""}</div><button class="btn quiet" type="button" data-edit="${r.id}">Ubah</button><button class="btn quiet" type="button" data-delete="${r.id}">Hapus</button></div>`).join("")}</div>` : empty("Belum ada jadwal ujian", "Tambahkan jadwal dari informasi yang dibagikan kampus.")}`;
  }

  el.onsubmit = async (e) => {
    if (e.target.id !== "exam-form") return;
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const msg = el.querySelector("#exam-msg");
    if (!f.tanggal || !f.mulai || !f.selesai) return say(msg, "Tanggal, jam mulai, dan jam selesai wajib diisi.");
    if (f.selesai <= f.mulai) return say(msg, "Jam selesai harus setelah jam mulai.");
    const payload = {
      matkul_id: m.id,
      jenis: f.jenis,
      tanggal: f.tanggal,
      jam_mulai: f.mulai,
      jam_selesai: f.selesai,
      ruangan: f.ruangan.trim() || null,
      catatan: f.catatan.trim() || null,
      updated_by: ctx.user.id,
    };
    const button = e.target.querySelector('[type="submit"]');
    button.disabled = true;
    notice = "";
    const result = editId
      ? await db.from("ujian").update(payload).eq("id", editId)
      : await db.from("ujian").insert({ ...payload, dibuat_oleh: ctx.user.id });
    if (result.error) {
      button.disabled = false;
      return say(msg, `Gagal menyimpan jadwal ujian. ${pesanError(result.error)}`);
    }
    notice = editId ? "Perubahan jadwal ujian tersimpan." : "Jadwal ujian berhasil ditambahkan.";
    editId = null;
    await load();
  };

  el.onclick = async (e) => {
    if (e.target.closest("[data-cancel-edit]")) { editId = null; return draw(); }
    const edit = e.target.closest("[data-edit]");
    if (edit) { notice = ""; editId = edit.dataset.edit; return draw(); }
    const del = e.target.closest("[data-delete]");
    if (!del) return;
    const row = rows.find((r) => r.id === del.dataset.delete);
    if (!confirm(`Hapus jadwal ujian ${row?.jenis || "ini"} tanggal ${row?.tanggal || ""}?`)) return;
    del.disabled = true;
    const { error } = await db.from("ujian").delete().eq("id", del.dataset.delete);
    if (error) { del.disabled = false; alert(`Gagal menghapus. ${pesanError(error)}`); return; }
    notice = "Jadwal ujian berhasil dihapus.";
    if (editId === del.dataset.delete) editId = null;
    await load();
  };

  load();
}
