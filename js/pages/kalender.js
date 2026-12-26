import { requireUser } from "../auth.js";
import { shell, showError, SKEL, empty, fmtD, esc, TZ } from "../ui.js";
import { todayISO } from "../data.js";
import { KALENDER } from "../kalender.js";

const ctx = await requireUser();
const monthLabel = (tgl) => new Date(`${tgl}T12:00:00Z`)
  .toLocaleDateString("id-ID", { timeZone: TZ, month: "long", year: "numeric" })
  .replace(/^./, (c) => c.toLocaleUpperCase("id-ID"));
const eventState = ({ mulai, selesai }) => {
  if (todayISO < mulai) return { label: "Akan datang", className: "" };
  if (todayISO <= selesai) return { label: "Berlangsung", className: "is-current" };
  return { label: "Selesai", className: "" };
};
const groups = KALENDER.reduce((acc, event) => {
  const key = event.mulai.slice(0, 7);
  (acc[key] ||= []).push(event);
  return acc;
}, {});
const months = Object.entries(groups);
const ongoing = KALENDER.filter((event) => event.mulai <= todayISO && todayISO <= event.selesai).length;
const upcoming = KALENDER.filter((event) => event.mulai > todayISO).length;
const timeline = months.map(([key, events]) => `<section class="timeline-month" aria-labelledby="month-${key}">
  <h2 id="month-${key}">${monthLabel(events[0].mulai)}</h2>
  <ol class="timeline-list">${events.map((event) => {
    const state = eventState(event);
    const dates = event.mulai === event.selesai ? fmtD(event.mulai) : `${fmtD(event.mulai)} – ${fmtD(event.selesai)}`;
    return `<li class="timeline-item ${state.className}">
      <article class="card timeline-card">
        <div class="timeline-date"><time datetime="${event.mulai}">${dates}</time></div>
        <div class="timeline-title">${esc(event.nama)}</div>
        <span class="tag timeline-status ${state.className}">${state.label}</span>
      </article>
    </li>`;
  }).join("")}</ol>
</section>`).join("");

shell(ctx, SKEL);
try {
  shell(ctx, `<div class="page-head calendar-head">
      <div><h1>Kalender akademik</h1><p class="muted">Agenda resmi Universitas Negeri Surabaya · Tahun akademik 2026/2027.</p></div>
      <a class="btn alt" href="kalender-akademik.png" target="_blank" rel="noopener">Dokumen resmi</a>
    </div>
    <div class="card calendar-summary">
      <div><span class="muted">Total agenda</span><strong>${KALENDER.length} kegiatan</strong></div>
      <p>${ongoing ? `${ongoing} sedang berlangsung` : "Tidak ada agenda yang sedang berlangsung"} · ${upcoming} akan datang</p>
    </div>
    <p class="muted calendar-note">Timeline menampilkan agenda yang perlu diketahui mahasiswa. Agenda administratif internal disaring; yudisium dan wisuda tidak ditampilkan karena belum memiliki tanggal pasti.</p>
    <div class="calendar-timeline">${timeline || empty("Belum ada agenda", "Agenda kalender akademik akan ditampilkan di sini.")}</div>`);
} catch (e) { showError(ctx, e); }
