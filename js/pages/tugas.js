import { db } from "../supabase.js";
import { requireUser } from "../auth.js";
import { shell, showError, SKEL, empty } from "../ui.js";
import { tugasQ } from "../data.js";
import { tugasCard, bindTugasToggle } from "../components.js";

const ctx = await requireUser();
let tab = "belum", data = null;
function draw() {
  const buka = data.filter((x) => x.status === "belum"), beres = data.filter((x) => x.status === "selesai");
  const list = tab === "belum" ? buka : beres;
  shell(ctx, `<h1>Tugas</h1>
    <div class="seg tugas-tabs"><button data-tab="belum" aria-pressed="${tab === "belum"}">Belum<span class="n">${buka.length}</span></button><button data-tab="selesai" aria-pressed="${tab === "selesai"}">Selesai<span class="n">${beres.length}</span></button></div>
    ${list.length ? `<div class="card list">${list.map(tugasCard).join("")}</div>` : (tab === "belum" ? empty("Semua beres", "Gak ada tugas yang menunggu.") : empty("Belum ada", "Tugas yang kamu selesaiin muncul di sini."))}`);
}
async function load() {
  try { data = await tugasQ(ctx.user.id); draw(); } catch (e) { showError(ctx, e); }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (b && data) { tab = b.dataset.tab; draw(); }
});
shell(ctx, SKEL);
bindTugasToggle(ctx, db, load);
load();
