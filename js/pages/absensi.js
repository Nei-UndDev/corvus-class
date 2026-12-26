import { requireUser } from "../auth.js";
import { shell, showError, SKEL, empty, esc, fmtD, ring } from "../ui.js";
import { absQ, rekap, STATUS } from "../data.js";

const ctx = await requireUser();
shell(ctx, SKEL);
try {
  const rows = await absQ(ctx.user.id);
  const r = rekap(rows);
  shell(ctx, `<div class="page-head"><h1>Absensi</h1>${rows.length ? '<button class="btn alt" id="csv">Unduh CSV</button>' : ""}</div>
    <div class="card sum">
      <div class="sum-top">${ring(r.persen)}<div class="grow"><div class="big">${r.persen === null ? "Belum ada data" : r.persen + "% hadir"}</div><div class="muted">dari ${r.total} pertemuan</div></div></div>
      ${r.total ? `<div class="share">${Object.keys(STATUS).filter((k) => r[k] > 0).map((k) => `<i class="s-${k}" style="flex:${r[k]}" title="${STATUS[k]}: ${r[k]}"></i>`).join("")}</div>` : ""}
      <div class="legend">${Object.keys(STATUS).map((k) => `<div><i class="dot s-${k}"></i><span>${STATUS[k]}</span><b>${r[k]}</b></div>`).join("")}</div>
    </div>
    <section class="hist"><div class="sec-head"><h2>Riwayat</h2><span class="meta">${rows.length} pertemuan</span></div>${rows.length ? `<div class="card list">${rows.map((x) => `<div class="row"><div class="grow"><div class="t">${esc(x.pertemuan?.matkul?.nama)}</div><div class="muted">${x.pertemuan ? fmtD(x.pertemuan.tanggal) : ""}${x.pertemuan?.pertemuan_ke ? " · pertemuan " + x.pertemuan.pertemuan_ke : ""}${x.keterangan ? " · " + esc(x.keterangan) : ""}</div></div><span class="st"><i class="dot s-${x.status}"></i>${STATUS[x.status]}</span></div>`).join("")}</div>` : empty("Belum ada riwayat", "Absensi dari PJ akan muncul di sini.")}</section>`);
  document.getElementById("csv")?.addEventListener("click", () => {
    const data = [["Matkul", "Tanggal", "Pertemuan", "Status", "Keterangan"], ...rows.map((x) => [x.pertemuan?.matkul?.nama, x.pertemuan?.tanggal, x.pertemuan?.pertemuan_ke, x.status, x.keterangan])];
    const csv = data.map((l) => l.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `absensi-${ctx.profile.nim || "saya"}.csv`;
    a.click();
  });
} catch (e) { showError(ctx, e); }
