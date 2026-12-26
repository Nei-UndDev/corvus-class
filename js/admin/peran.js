// Panel Admin → Peran: tambah / cabut peran ketua kelas, PJ matkul, dan admin
import { db } from "../supabase.js";
import { esc, ok, say, pesanError, errorCard } from "../ui.js";

const PERAN = { ketua_kelas: "Ketua kelas", pj_matkul: "PJ matkul", admin: "Admin" };

export async function peranPanel(el, ctx) {
  el.innerHTML = '<div class="sk"></div>';
  let users, roles, matkul, q = "", buka = null;

  async function muat() {
    [users, roles, matkul] = await Promise.all([
      db.from("users").select("id, full_name, nim, kelas_id, kelas(nama)").order("full_name").then(ok),
      db.from("user_roles").select("id, user_id, role, matkul_id, matkul(nama)").neq("role", "mahasiswa").then(ok),
      db.from("matkul").select("id, nama, kelas_id").order("nama").then(ok),
    ]);
    draw();
  }
  const tag = (r) => `<span class="tag ${r.role === "admin" ? "alert" : ""}">${PERAN[r.role]}${r.matkul ? " · " + esc(r.matkul.nama) : ""}</span>`;

  function userRow(u) {
    const mine = roles.filter((r) => r.user_id === u.id);
    const opsiMk = matkul.filter((m) => m.kelas_id === u.kelas_id || m.kelas_id === null);
    const jenis = Object.entries(PERAN).filter(([k]) => (k === "admin" || u.kelas_id) && !(k !== "pj_matkul" && mine.some((r) => r.role === k)));
    return `<details class="u" data-u="${u.id}" ${buka === u.id ? "open" : ""}>
      <summary><div class="grow"><div class="t">${esc(u.full_name)}</div><div class="muted">${[u.nim && "NIM " + esc(u.nim), u.kelas?.nama && esc(u.kelas.nama)].filter(Boolean).join(" · ") || "Tanpa kelas"}</div></div>${mine.map(tag).join(" ")}</summary>
      <div class="u-body">
        ${mine.length ? `<div class="u-roles">${mine.map((r) => `<div class="row">${tag(r)}<button class="btn quiet" type="button" data-cabut="${r.id}">Cabut</button></div>`).join("")}</div>` : '<p class="muted">Belum punya peran khusus</p>'}
        ${jenis.length ? `<div class="form-row u-add"><label>Tambah peran<select data-jenis>${jenis.map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
          <label data-mk-wrap hidden>Mata kuliah<select data-mk>${opsiMk.map((m) => `<option value="${m.id}">${esc(m.nama)}</option>`).join("")}</select></label></div>
          <button class="btn alt" type="button" data-tambah>Tambah</button>` : ""}
        <p class="note" data-msg hidden></p></div></details>`;
  }
  function draw() {
    el.innerHTML = `<label class="pick">Cari pengguna<input id="q" type="search" placeholder="Nama atau NIM" value="${esc(q)}"></label>
      <div class="sec-head" style="margin-top:24px"><h2>Pengguna</h2><span class="meta" id="hit"></span></div>
      <div class="card list" id="users">${users.map(userRow).join("") || '<div class="empty"><b>Belum ada pengguna</b></div>'}</div>`;
    el.querySelectorAll("[data-jenis]").forEach(syncJenis);
    saring();
  }
  function saring() {
    const k = q.trim().toLowerCase(); let n = 0;
    el.querySelectorAll("details.u").forEach((d) => {
      const u = users.find((x) => x.id === d.dataset.u);
      const cocok = !k || u.full_name.toLowerCase().includes(k) || (u.nim || "").includes(k);
      d.hidden = !cocok; if (cocok) n++;
    });
    const h = el.querySelector("#hit"); if (h) h.textContent = n + " pengguna";
  }
  function syncJenis(sel) {
    const w = sel.closest(".u-body").querySelector("[data-mk-wrap]");
    w.hidden = sel.value !== "pj_matkul";
  }

  el.oninput = (e) => { if (e.target.id === "q") { q = e.target.value; saring(); } };
  el.onchange = (e) => { if (e.target.matches("[data-jenis]")) syncJenis(e.target); };
  el.onclick = async (e) => {
    const body = e.target.closest(".u-body"); if (!body) return;
    const uid = e.target.closest("details").dataset.u, msg = body.querySelector("[data-msg]");
    buka = uid;
    if (e.target.matches("[data-cabut]")) {
      const r = roles.find((x) => x.id === e.target.dataset.cabut);
      if (r.role === "admin" && r.user_id === ctx.user.id) return say(msg, "Peran admin akunmu sendiri tidak bisa dicabut dari sini");
      e.target.disabled = true;
      const { error } = await db.from("user_roles").delete().eq("id", r.id);
      if (error) { e.target.disabled = false; return say(msg, "Gagal mencabut. " + pesanError(error)); }
      return muat();
    }
    if (e.target.matches("[data-tambah]")) {
      const role = body.querySelector("[data-jenis]").value, mk = role === "pj_matkul" ? body.querySelector("[data-mk]").value : null;
      if (role === "pj_matkul" && !mk) return say(msg, "Pilih mata kuliahnya dulu");
      if (roles.some((r) => r.user_id === uid && r.role === role && (r.matkul_id || null) === mk)) return say(msg, "Peran itu sudah ada");
      const nama = users.find((x) => x.id === uid).full_name;
      if (role === "admin" && !confirm(`Jadikan ${nama} admin? Admin bisa mengubah semua data kelas.`)) return;
      e.target.disabled = true;
      const { error } = await db.from("user_roles").insert({ user_id: uid, role, matkul_id: mk });
      if (error) { e.target.disabled = false; return say(msg, "Gagal menambah. " + pesanError(error)); }
      muat();
    }
  };

  try { await muat(); } catch (e) { el.innerHTML = errorCard(e); }
}
