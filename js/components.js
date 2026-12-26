import { esc, fmtDT, hhmm, pesanError, TZ } from "./ui.js";
import { rel } from "./data.js";

const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const nowWIB = () => {
  const p = new Date().toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return { label: p.slice(0, 5), min: toMin(p) };
};

export function agendaList(items, { showNow = false } = {}) {
  const now = showNow ? nowWIB() : null;
  let nowInserted = false;
  const nowRow = () => `<div class="now"><em>${now.label}</em><span></span><em>Sekarang</em></div>`;
  const parts = [];

  for (const j of items) {
    const start = toMin(j.jam_mulai), end = toMin(j.jam_selesai);
    let cls = "slot", state = j.is_reschedule ? '<span class="tag">Pindah jadwal</span>' : "", prog = "";
    if (now) {
      if (now.min >= end) {
        cls = "slot done";
        state = '<span class="state quiet">Selesai</span>';
      } else {
        if (!nowInserted) { parts.push(nowRow()); nowInserted = true; }
        if (now.min >= start) {
          cls = "slot live";
          const pct = Math.min(100, Math.max(0, Math.round(((now.min - start) / Math.max(1, end - start)) * 100)));
          state = `<span class="state">Berlangsung<small>${end - now.min} mnt lagi</small></span>`;
          prog = `<div class="prog"><i style="width:${pct}%"></i></div>`;
        }
      }
    }
    const sub = [j.ruangan, j.matkul?.dosen_nama].filter(Boolean).map(esc).join(" · ");
    parts.push(`<div class="${cls}"><div class="when"><b>${hhmm(j.jam_mulai)}</b><span>${hhmm(j.jam_selesai)}</span></div><div class="grow"><div class="t">${esc(j.matkul?.nama)}</div><div class="muted">${sub}</div>${prog}</div>${state}</div>`);
  }
  if (now && !nowInserted && items.length) parts.push(nowRow());
  return `<div class="card agenda">${parts.join("")}</div>`;
}

export function ujianList(items, { showDate = false } = {}) {
  return `<div class="card list exam-list">${items.map((u) => `<div class="row exam-row"><div class="exam-date"><b>${showDate ? esc(new Date(`${u.tanggal}T12:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })) : ""}</b><span>${esc(String(u.jam_mulai).slice(0, 5))}–${esc(String(u.jam_selesai).slice(0, 5))}</span></div><div class="grow"><div class="t">${esc(u.matkul?.nama)}</div><div class="muted">${u.ruangan ? esc(u.ruangan) : "Ruangan belum ditentukan"}</div>${u.catatan ? `<div class="muted exam-note">${esc(u.catatan)}</div>` : ""}</div><span class="tag exam-tag">${esc(u.jenis)}</span></div>`).join("")}</div>`;
}

export const tugasCard = (t) => {
  const late = t.status === "belum" && new Date(t.deadline) < new Date();
  const selesai = t.status === "selesai";
  return `<div class="row task-row ${selesai ? "done" : ""}"><div class="grow"><div class="t">${esc(t.judul)}</div><div class="muted">${esc(t.matkul?.nama)} · ${fmtDT(t.deadline)}</div></div><span class="tag ${selesai ? "task-done-tag" : late ? "alert" : ""}">${selesai ? "Selesai" : rel(t.deadline)}</span><button class="task-toggle ${selesai ? "is-done" : ""}" type="button" data-task-toggle data-tid="${t.id}" data-s="${t.status}" aria-label="${selesai ? "Batal selesai" : "Tandai selesai"}: ${esc(t.judul)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg><span>${selesai ? "Batal selesai" : "Tandai selesai"}</span></button></div>`;
};

let toastTimer;
function toast(message, { isError = false, undo } = {}) {
  let el = document.getElementById("task-status-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "task-status-toast";
    el.className = "task-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-atomic", "true");
    document.body.append(el);
  }
  el.classList.toggle("is-error", isError);
  el.textContent = message;
  if (undo) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toast-undo";
    b.textContent = "Urungkan";
    b.onclick = () => { el.hidden = true; undo(); };
    el.append(b);
  }
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 6000 : 4200);
}

// Satu handler untuk ubah status tugas, dipakai Beranda dan halaman Tugas.
// Langsung tersimpan (bisa dibalik), jadi tanpa dialog konfirmasi: ada tombol Urungkan di toast.
export function bindTugasToggle(ctx, db, reload) {
  const simpan = async (tid, status) => {
    const { error } = await db.from("tugas_status").upsert({ tugas_id: tid, user_id: ctx.user.id, status, updated_at: new Date().toISOString() }, { onConflict: "tugas_id,user_id" });
    if (error) throw error;
    await reload();
  };
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-task-toggle]");
    if (!b) return;
    b.disabled = true;
    const tid = b.dataset.tid, completing = b.dataset.s !== "selesai";
    const title = b.closest(".task-row")?.querySelector(".t")?.textContent?.trim() || "Tugas";
    try {
      await simpan(tid, completing ? "selesai" : "belum");
      toast(completing ? `“${title}” selesai.` : `“${title}” kembali ke belum selesai.`, {
        undo: () => simpan(tid, completing ? "belum" : "selesai").catch((err) => toast(`Gagal mengurungkan. ${pesanError(err)}`, { isError: true })),
      });
    } catch (err) {
      b.disabled = false;
      toast(`Gagal menyimpan. ${pesanError(err)}`, { isError: true });
    }
  });
}
