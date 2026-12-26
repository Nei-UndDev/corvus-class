import { requireUser } from "../auth.js";
import { shell, showError, SKEL, empty, fmtD, TZ } from "../ui.js";
import { jadwalQ, ujianQ, todayISO, HARI } from "../data.js";
import { agendaList, ujianList } from "../components.js";
import { alasanLibur } from "../kalender.js";
import { awalPekan, geserTanggal } from "../tanggal.js";

const ctx = await requireUser();
let tanggal = todayISO, jadwal = null, ujian = null;
const hariDariTanggal = (tgl) => new Date(`${tgl}T12:00:00Z`).toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long" }).replace(/^./, (c) => c.toUpperCase());

// Satu pekan (Senin–Minggu): titik biru = hari ini, titik merah = ada ujian
function stripPekan() {
  const senin = awalPekan(tanggal);
  const hari = HARI.map((h, i) => {
    const iso = geserTanggal(senin, i);
    const mk = `${iso === todayISO ? "<i></i>" : ""}${ujian.some((x) => x.tanggal === iso) ? '<i class="ujian"></i>' : ""}`;
    return `<button class="week-day" type="button" data-tgl="${iso}" aria-pressed="${iso === tanggal}" aria-label="${h}, ${fmtD(iso)}"><span>${h.slice(0, 3)}</span><b>${Number(iso.slice(8))}</b><span class="mk">${mk}</span></button>`;
  }).join("");
  return `<div class="week" role="group" aria-label="Pilih hari"><button class="btn alt week-step" type="button" data-step="-7" aria-label="Pekan sebelumnya">‹</button>${hari}<button class="btn alt week-step" type="button" data-step="7" aria-label="Pekan berikutnya">›</button></div>
    <div class="week-tools"><label class="jump">Lompat ke tanggal<input id="tanggal-jadwal" type="date" value="${tanggal}"></label>${tanggal !== todayISO ? '<button class="btn ghost" type="button" data-hari-ini>Hari ini</button>' : ""}</div>`;
}

function render(fokus = false) {
  const hari = hariDariTanggal(tanggal);
  const libur = alasanLibur(tanggal);
  const ujianHariIni = ujian.filter((x) => x.tanggal === tanggal);
  const rutin = libur ? [] : jadwal.filter((x) => !x.tanggal_spesifik && x.hari === hari);
  const khusus = jadwal.filter((x) => x.tanggal_spesifik === tanggal);
  const ujianMendatang = ujian.filter((x) => x.tanggal >= todayISO && x.tanggal !== tanggal).slice(0, 5);
  shell(ctx, `<div class="page-head schedule-head"><div><h1>Jadwal</h1><p class="muted">Ketuk hari untuk lihat kelas atau ujian.</p></div><a class="btn alt" href="kalender.html">Kalender akademik</a></div>
    ${stripPekan()}
    <h2 class="selected-date">${fmtD(tanggal)} · ${hari}</h2>
    ${ujianHariIni.length
      ? `<div class="day-notice"><b>Ada jadwal ujian</b><span>Jadwal kuliah rutin tidak ditampilkan pada tanggal ini.</span></div>${ujianList(ujianHariIni)}`
      : `${rutin.length ? agendaList(rutin, { showNow: tanggal === todayISO }) : empty("Gak ada kelas rutin", libur ? `${libur}, gak ada kuliah rutin.` : `${hari} biasanya kosong.`)}${khusus.length ? `<section class="khusus"><h2>Jadwal khusus</h2>${agendaList(khusus)}</section>` : ""}`}
    ${ujianMendatang.length ? `<section class="exam-upcoming"><div class="sec-head"><h2>Ujian mendatang</h2><span class="meta">${ujianMendatang.length} jadwal</span></div>${ujianList(ujianMendatang, { showDate: true })}</section>` : ""}`);
  const pilih = (tgl) => { tanggal = tgl; render(true); };
  document.querySelector("#tanggal-jadwal").onchange = (e) => { if (e.target.value) pilih(e.target.value); };
  document.querySelectorAll("[data-tgl]").forEach((b) => { b.onclick = () => pilih(b.dataset.tgl); });
  document.querySelectorAll("[data-step]").forEach((b) => { b.onclick = () => pilih(geserTanggal(tanggal, Number(b.dataset.step))); });
  document.querySelector("[data-hari-ini]")?.addEventListener("click", () => pilih(todayISO));
  if (fokus) document.querySelector('.week-day[aria-pressed="true"]')?.focus({ preventScroll: true }); // render ulang membuang fokus keyboard
}
shell(ctx, SKEL);
try {
  [jadwal, ujian] = await Promise.all([jadwalQ(ctx.profile.kelas_id), ujianQ()]);
  render();
} catch (e) { showError(ctx, e); }
