// Halaman Kelola: untuk admin, ketua kelas, dan PJ matkul (isi mengikuti peran)
import { db } from "../supabase.js";
import { requireUser } from "../auth.js";
import { shell, showError, SKEL, esc, ok, $ } from "../ui.js";
import { absensiPanel } from "../kelola/absensi.js";
import { tugasPanel } from "../kelola/tugas.js";
import { jadwalPanel } from "../kelola/jadwal.js";
import { ujianPanel } from "../kelola/ujian.js";

const ctx = await requireUser({ need: "manage" });
const PANELS = { absensi: ["Absensi", absensiPanel], tugas: ["Tugas", tugasPanel], jadwal: ["Jadwal", jadwalPanel], ujian: ["Ujian", ujianPanel] };
let tab = PANELS[location.hash.slice(1)] ? location.hash.slice(1) : "absensi", matkul = [], dipilih = null;

// Matkul yang boleh dikelola: admin semua, ketua kelas semua di kelasnya, PJ hanya matkul miliknya
async function matkulKelola() {
  const rows = ok(await db.from("matkul").select("id, nama, dosen_nama, kelas_id, kelas(nama)").order("nama"));
  return rows.filter((m) => ctx.isAdmin || (ctx.isKetua && m.kelas_id === ctx.profile.kelas_id) || ctx.pjMatkul.has(m.id));
}
function mount() {
  const m = matkul.find((x) => x.id === dipilih);
  if (m?.kelas_id === null && !["jadwal", "ujian"].includes(tab)) {
    tab = "jadwal";
    history.replaceState(null, "", "#jadwal");
  }
  PANELS[tab][1]($("#panel"), ctx, m);
}
function frame() {
  const selected = matkul.find((x) => x.id === dipilih);
  if (selected?.kelas_id === null && !["jadwal", "ujian"].includes(tab)) {
    tab = "jadwal";
    history.replaceState(null, "", "#jadwal");
  }
  const tabs = selected?.kelas_id === null
    ? { jadwal: PANELS.jadwal, ujian: PANELS.ujian }
    : PANELS;
  shell(ctx, `<h1>Kelola</h1><p class="muted">${selected?.kelas_id === null ? "Jadwal dan ujian MKWU ini berlaku untuk semua kelas." : "Atur absensi, tugas, jadwal, dan ujian untuk mata kuliah yang jadi tanggung jawabmu."}</p>
    <div class="seg tabs" role="group" aria-label="Bagian">${Object.entries(tabs).map(([k, [v]]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v}</button>`).join("")}</div>
    <label class="pick">Mata kuliah<select id="mk">${matkul.map((m) => `<option value="${m.id}" ${m.id === dipilih ? "selected" : ""}>${esc(m.nama)} · ${esc(m.kelas?.nama || "Semua kelas")}</option>`).join("")}</select></label>
    <div id="panel" style="margin-top:24px"></div>`);
  $("#mk").onchange = (e) => { dipilih = e.target.value; frame(); };
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab; history.replaceState(null, "", "#" + tab);
    document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    mount();
  }));
  mount();
}
shell(ctx, SKEL);
try {
  matkul = await matkulKelola();
  dipilih = matkul[0]?.id;
  if (!matkul.length) shell(ctx, `<h1>Kelola</h1><div class="card empty" style="margin-top:24px"><b>Belum ada mata kuliah yang bisa kamu kelola</b><span class="muted">Minta admin menambahkan mata kuliah atau menetapkanmu sebagai PJ</span></div>`);
  else frame();
} catch (e) { showError(ctx, e); }
