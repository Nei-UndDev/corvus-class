// Halaman Admin: hanya untuk admin (kelola peran pengguna dan mata kuliah)
import { requireUser } from "../auth.js";
import { shell, SKEL, $ } from "../ui.js";
import { peranPanel } from "../admin/peran.js";
import { matkulPanel } from "../admin/matkul.js";

const ctx = await requireUser({ need: "admin" });
const PANELS = { peran: ["Peran pengguna", peranPanel], matkul: ["Mata kuliah", matkulPanel] };
let tab = PANELS[location.hash.slice(1)] ? location.hash.slice(1) : "peran";

const mount = () => PANELS[tab][1]($("#panel"), ctx);
shell(ctx, SKEL);
shell(ctx, `<h1>Admin</h1><p class="muted">Tetapkan siapa ketua kelas dan PJ matkul, serta atur daftar mata kuliah</p>
  <div class="seg tabs" role="group" aria-label="Bagian">${Object.entries(PANELS).map(([k, [v]]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v}</button>`).join("")}</div>
  <div id="panel" style="margin-top:24px"></div>`);
document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => {
  tab = b.dataset.tab; history.replaceState(null, "", "#" + tab);
  document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  mount();
}));
mount();
