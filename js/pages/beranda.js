import { db } from "../supabase.js";
import { requireUser } from "../auth.js";
import { shell, showError, esc, SKEL, TZ, empty, ring } from "../ui.js";
import { jadwalQ, tugasQ, absQ, ulangTahunQ, isToday, rekap, todayISO } from "../data.js";
import { alasanLibur } from "../kalender.js";
import { agendaList, tugasCard, bindTugasToggle } from "../components.js";

const ctx = await requireUser();
async function render() {
  try {
    const [j, t, a, bd] = await Promise.all([jadwalQ(ctx.profile.kelas_id), tugasQ(ctx.user.id), absQ(ctx.user.id), ulangTahunQ()]);
    const tgl = new Date().toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
    const hariIni = j.filter(isToday), buka = t.filter((x) => x.status === "belum"), r = rekap(a);
    const libur = alasanLibur(todayISO);
    const me = bd.find((x) => x.is_me), lain = bd.filter((x) => !x.is_me);
    shell(ctx, `<div class="head"><h1>${tgl}</h1><p class="muted">${esc(ctx.profile.full_name)}${ctx.profile.kelas ? " · " + esc(ctx.profile.kelas.nama) : ""}</p></div>
      ${bd.length ? `<div class="card ultah">${me ? `<span class="t">Selamat ulang tahun, ${esc(me.full_name.split(" ")[0])}</span>` : ""}${lain.length ? `<span class="muted">Ulang tahun hari ini: ${lain.map((x) => esc(x.full_name) + " (" + esc(x.kelas_nama) + ")").join(", ")}</span>` : ""}</div>` : ""}
      <div class="cols">
        <section><div class="sec-head"><h2>Kelas hari ini</h2><a href="jadwal.html">Semua jadwal</a></div>${hariIni.length ? agendaList(hariIni, { showNow: true }) : (libur ? empty("Libur kuliah", `${libur}, gak ada kuliah rutin.`) : empty("Gak ada kelas", "Hari ini bebas, nikmatin aja."))}</section>
        <section><div class="sec-head"><h2>Tugas terdekat</h2><a href="tugas.html">Lihat semua</a></div>${buka.length ? `<div class="card list">${buka.slice(0, 3).map(tugasCard).join("")}</div>` : empty("Semua beres", "Gak ada tugas yang menunggu.")}</section>
      </div>
      <div class="card hadir">${ring(r.persen)}<div class="grow"><div class="big">${r.persen === null ? "Belum ada data" : r.persen + "% hadir"}</div><div class="muted">${r.hadir} hadir dari ${r.total} pertemuan · <a href="absensi.html" style="color:var(--accent-ink);font-weight:500">Lihat detail</a></div></div></div>`);
  } catch (e) { showError(ctx, e); }
}
shell(ctx, SKEL);
bindTugasToggle(ctx, db, render);
render();
