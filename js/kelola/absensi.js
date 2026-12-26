// Panel Kelola → Absensi: tiap mata kuliah punya 16 slot pertemuan; satu slot berlangsung atau ditiadakan
import { db } from "../supabase.js";
import { esc, ok, say, fmtD, pesanError, errorCard } from "../ui.js";
import { STATUS, todayISO } from "../data.js";
import { SLOT, slotAwal, bentrok, ringkasan } from "../pertemuan.js";

export async function absensiPanel(el, ctx, m) {
  el.innerHTML = '<div class="sk"></div>';
  let siswa, rows = [], k = 1, tanggal = todayISO, status = "berlangsung", catatan = "", st = {}, ket = {}, dirty = false;
  const baris = (n) => rows.find((r) => r.pertemuan_ke === n);
  const muat = async () => { rows = ok(await db.from("pertemuan").select("id, pertemuan_ke, tanggal, status, catatan").eq("matkul_id", m.id).order("pertemuan_ke")); };

  async function pilih(n) {
    k = n;
    const r = baris(n);
    tanggal = r?.tanggal ?? todayISO; status = r?.status ?? "berlangsung"; catatan = r?.catatan ?? "";
    st = Object.fromEntries(siswa.map((s) => [s.id, "hadir"])); ket = {};
    if (r?.status === "berlangsung") ok(await db.from("absensi").select("user_id, status, keterangan").eq("pertemuan_id", r.id)).forEach((a) => { st[a.user_id] = a.status; ket[a.user_id] = a.keterangan || ""; });
    dirty = false;
    draw();
  }

  const ringkasHadir = () => {
    const c = Object.fromEntries(Object.keys(STATUS).map((s) => [s, 0]));
    siswa.forEach((s) => { c[st[s.id]]++; });
    return Object.entries(STATUS).map(([s, v]) => `${c[s]} ${v.toLowerCase()}`).join(" · ");
  };
  const tally = () => { const n = el.querySelector("#tally"); if (n) n.textContent = (status === "ditiadakan" ? "Tidak dihitung dalam kehadiran" : ringkasHadir()) + (dirty ? " · belum disimpan" : ""); };
  const ubah = () => { dirty = true; tally(); };

  const row = (s) => `<div class="row mhs" data-u="${s.id}"><div class="grow"><div class="t">${esc(s.full_name)}</div><div class="muted">${esc(s.nim || "")}</div></div>
    <div class="seg mini" role="group" aria-label="Status ${esc(s.full_name)}">${Object.entries(STATUS).map(([s2, v]) => `<button type="button" data-st="${s2}" aria-pressed="${st[s.id] === s2}">${v}</button>`).join("")}</div>
    <input class="ket" placeholder="Keterangan (opsional)" value="${esc(ket[s.id] || "")}" ${st[s.id] === "hadir" ? "hidden" : ""}></div>`;

  function draw() {
    const r = baris(k), tiada = status === "ditiadakan", rk = ringkasan(rows);
    const grid = SLOT.map((n) => {
      const b = baris(n), cls = b ? (b.status === "ditiadakan" ? "off" : "ada") : "";
      const ket2 = b ? `${fmtD(b.tanggal)}${b.status === "ditiadakan" ? ", ditiadakan" : ", terlaksana"}` : "belum diisi";
      return `<button type="button" class="pt-btn ${cls}" data-slot="${n}" aria-pressed="${n === k}" aria-label="Pertemuan ${n}, ${ket2}"><b>${n}</b><i></i></button>`;
    }).join("");
    el.innerHTML = `<div class="card pad">
        <div class="sec-head"><h2>Pertemuan</h2><span class="meta">${rk.jalan} terlaksana · ${rk.tiada} ditiadakan · ${rk.belum} belum</span></div>
        <div class="pt-grid" role="group" aria-label="Pilih pertemuan">${grid}</div>
        <div class="pt-legend muted"><span><i class="ada"></i>Terlaksana</span><span><i class="off"></i>Ditiadakan</span></div>
        <h2 class="pt-title">Pertemuan ${k}</h2>
        <div class="form-row"><label>Tanggal<input type="date" id="tgl" value="${esc(tanggal)}"></label>
          <label>${tiada ? "Alasan (opsional)" : "Topik (opsional)"}<input id="catatan" maxlength="200" value="${esc(catatan)}"></label></div>
        <div class="pt-status"><span class="lbl" id="st-l">Status pertemuan</span><div class="seg" role="group" aria-labelledby="st-l"><button type="button" data-status="berlangsung" aria-pressed="${!tiada}">Berlangsung</button><button type="button" data-status="ditiadakan" aria-pressed="${tiada}">Ditiadakan</button></div></div>
        ${r ? '<p class="hint">Pertemuan ini sudah tersimpan. Menyimpan lagi memperbarui isinya.</p>' : ""}</div>
      ${tiada
        ? '<div class="card empty" style="margin-top:24px"><b>Pertemuan ditiadakan</b><span class="muted">Tidak dihitung dalam persentase kehadiran, dan absensi mahasiswa tidak dicatat.</span></div>'
        : `<div class="sec-head" style="margin-top:24px"><h2>${siswa.length} mahasiswa</h2><button class="btn alt" id="semua" type="button">Semua hadir</button></div>
      ${siswa.length ? `<div class="card list">${siswa.map(row).join("")}</div>` : '<div class="card empty"><b>Belum ada mahasiswa</b><span class="muted">Mahasiswa muncul setelah mengisi profil dan memilih kelas ini</span></div>'}`}
      <div class="savebar"><p class="note" id="msg" role="status" hidden></p><div class="savebar-row"><span class="tally" id="tally" aria-live="polite"></span><button class="btn" id="simpan" type="button" ${!tiada && !siswa.length ? "disabled" : ""}>${tiada ? "Simpan pertemuan" : "Simpan absensi"}</button></div></div>`;
    tally();
  }

  el.onclick = async (e) => {
    const slot = e.target.closest("[data-slot]");
    if (slot) {
      if (dirty && !confirm("Perubahan belum disimpan dan akan hilang kalau pindah pertemuan. Lanjut pindah?")) return;
      try { await pilih(Number(slot.dataset.slot)); } catch (err) { say(el.querySelector("#msg"), pesanError(err)); }
      return;
    }
    const stat = e.target.closest("[data-status]");
    if (stat) { status = stat.dataset.status; ubah(); return draw(); }
    const b = e.target.closest("[data-st]");
    if (b) {
      const r = b.closest("[data-u]"), u = r.dataset.u;
      st[u] = b.dataset.st;
      r.querySelectorAll("[data-st]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      r.querySelector(".ket").hidden = st[u] === "hadir";
      return ubah();
    }
    if (e.target.id === "semua") {
      siswa.forEach((s) => { st[s.id] = "hadir"; ket[s.id] = ""; });
      el.querySelectorAll("[data-u]").forEach((r) => {
        r.querySelectorAll("[data-st]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.st === "hadir"));
        const kt = r.querySelector(".ket"); kt.hidden = true; kt.value = "";
      });
      return ubah();
    }
    if (e.target.id !== "simpan") return;
    const msg = el.querySelector("#msg"), btn = e.target;
    const tgl = el.querySelector("#tgl").value;
    if (!tgl) return say(msg, "Isi tanggal pertemuan");
    const dobel = bentrok(rows, k, tgl);
    if (dobel) return say(msg, `Tanggal itu sudah dipakai pertemuan ke-${dobel.pertemuan_ke}`);
    if (status === "ditiadakan" && baris(k)?.status === "berlangsung" && !confirm("Absensi yang sudah tersimpan untuk pertemuan ini akan dihapus. Lanjut?")) return;
    btn.disabled = true;
    try {
      const p = ok(await db.from("pertemuan").upsert({ matkul_id: m.id, pertemuan_ke: k, tanggal: tgl, status, catatan: catatan.trim() || null, input_oleh: ctx.user.id }, { onConflict: "matkul_id,pertemuan_ke" }).select("id").single());
      if (status === "berlangsung") ok(await db.from("absensi").upsert(siswa.map((s) => ({ pertemuan_id: p.id, user_id: s.id, status: st[s.id], keterangan: st[s.id] === "hadir" ? null : (ket[s.id] || "").trim() || null })), { onConflict: "pertemuan_id,user_id" }));
      await muat();
      tanggal = tgl; dirty = false;
      draw();
      say(el.querySelector("#msg"), status === "ditiadakan" ? `Pertemuan ${k} ditandai ditiadakan` : `Pertemuan ${k} tersimpan untuk ${siswa.length} mahasiswa`);
    } catch (err) {
      btn.disabled = false;
      say(msg, "Gagal menyimpan. " + (err.code === "23505" ? "Tanggal itu sudah dipakai pertemuan lain." : pesanError(err)));
    }
  };
  el.onchange = (e) => {
    if (e.target.id === "tgl") { tanggal = e.target.value; ubah(); }
    if (e.target.classList.contains("ket")) ket[e.target.closest("[data-u]").dataset.u] = e.target.value;
  };
  el.oninput = (e) => {
    if (e.target.id === "catatan") { catatan = e.target.value; ubah(); }
    if (e.target.classList.contains("ket")) ubah();
  };

  try {
    siswa = ok(await db.from("users").select("id, full_name, nim").eq("kelas_id", m.kelas_id).order("full_name"));
    await muat();
    await pilih(slotAwal(rows, todayISO));
  } catch (e) { el.innerHTML = errorCard(e); }
}
