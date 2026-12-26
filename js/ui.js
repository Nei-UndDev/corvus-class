import { signOut, roleLabels } from "./auth.js";
import { pesanError } from "./errors.js";

export { pesanError };

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const ok = (r) => { if (r.error) throw r.error; return r.data; };
export const TZ = "Asia/Jakarta";
export const fmtDT = (d) => new Date(d).toLocaleString("id-ID", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const fmtD = (d) => new Date(d + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
export const hhmm = (t) => String(t).slice(0, 5);
export const SKEL = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
export const empty = (t, sub) => `<div class="card empty"><b>${t}</b><span class="muted">${sub}</span></div>`;
export const ring = (p) => {
  const c = 188.5;
  const off = c * (1 - (p || 0) / 100);
  return `<div class="ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="ring-track" cx="36" cy="36" r="30"/><circle class="ring-fill" cx="36" cy="36" r="30" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 36 36)"/></svg><b>${p === null ? "–" : p + "%"}</b></div>`;
};

const ICON = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  jadwal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  tugas: '<path d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9"/>',
  absen: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  kelola: '<path d="M4 21v-5l11-11 5 5L9 21H4zM13 7l5 5"/>',
  admin: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>',
  more: '<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const TABS = [["beranda.html", "Beranda", "home"], ["jadwal.html", "Jadwal", "jadwal"], ["tugas.html", "Tugas", "tugas"], ["absensi.html", "Absensi", "absen"]];

// Kerangka halaman (samping di desktop, atas + tab bawah di HP)
export function shell(ctx, content) {
  const cur = location.pathname.split("/").pop() || "index.html";
  const tabs = [...TABS];
  if (ctx.canManage) tabs.push(["kelola.html", "Kelola", "kelola"]);
  if (ctx.isAdmin) tabs.push(["admin.html", "Admin", "admin"]);
  const sidebarTabs = [...tabs.slice(0, 2), ["kalender.html", "Kalender Akademik", "calendar"], ...tabs.slice(2)];
  // HP: maksimal 5 tab. Kalender, Kelola, dan Admin masuk "Lainnya" kalau lebih dari satu.
  const extras = [["kalender.html", "Kalender", "calendar"], ...tabs.slice(TABS.length)];
  const sidebarNav = sidebarTabs.map(([h, l, i]) => `<a href="${h}" ${cur === h ? 'aria-current="page"' : ""}>${svg(i)}<span>${l}</span></a>`).join("");
  const link = ([h, l, i]) => `<a href="${h}" ${cur === h ? 'aria-current="page"' : ""}>${svg(i)}<span>${l}</span></a>`;
  const more = extras.length > 1
    ? `<details class="more" ${extras.some(([h]) => h === cur) ? "data-current" : ""}><summary aria-label="Menu lainnya">${svg("more")}<span>Lainnya</span></summary><div class="more-pop">${extras.map(link).join("")}</div></details>`
    : extras.map(link).join("");
  const mobileNav = TABS.map(link).join("") + more;
  const me = ctx.profile;
  const sub = [me.nim && "NIM " + me.nim, me.kelas?.nama, ...roleLabels(ctx)].filter(Boolean).map(esc).join(" · ");
  const legal = '<span class="fine"><a href="terms.html">Ketentuan</a> · <a href="privacy.html">Privasi</a></span>';
  const brand = `<div class="brand"><span class="mark">C</span>Corvus Class</div>`;
  $("#app").innerHTML = `<aside class="side">${brand}<nav class="navlist">${sidebarNav}</nav>
      <div class="who"><b>${esc(me.full_name)}</b><span class="muted">${sub}</span>${legal}<button class="btn ghost" data-signout>Keluar</button></div></aside>
    <div><header class="top">${brand}<details class="me"><summary aria-label="Menu akun">${esc(me.full_name.trim().charAt(0).toUpperCase())}</summary>
      <div class="pop"><b>${esc(me.full_name)}</b><span class="muted">${sub}</span>${legal}<button class="btn ghost" data-signout>Keluar</button></div></details></header>
      <main>${content}</main><nav class="tabbar" style="--n:5">${mobileNav}</nav></div>`;
  document.querySelectorAll("[data-signout]").forEach((b) => { b.onclick = signOut; });
}

// Menu popover (akun, Lainnya) menutup saat klik di luar atau tekan Escape
const tutupMenu = (luar) => document.querySelectorAll(".more[open], .me[open]").forEach((d) => { if (!luar || !d.contains(luar)) d.open = false; });
document.addEventListener("click", (e) => tutupMenu(e.target));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupMenu(); });
document.addEventListener("click", (e) => { if (e.target.closest("[data-reload]")) location.reload(); });

export const errorCard = (e, aksi = "memuat data") => `<div class="card err"><p>Gagal ${aksi}. ${esc(pesanError(e))}</p><button class="btn alt" type="button" data-reload>Muat ulang</button></div>`;
export const showError = (ctx, e) => shell(ctx, errorCard(e));

// Pesan singkat di bawah formulir (teks aman, bukan HTML)
export function say(el, msg) { el.textContent = msg; el.hidden = !msg; }
