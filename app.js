// Konfigurasi Supabase ada di config.js (file ini aman ditimpa kapan saja)
const cfgProblem = (() => {
  if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined")
    return "config.js belum terbaca. Cek: nama file persis config.js (bukan config.js.txt), satu folder dengan index.html, dan index.html terbaru sudah dipakai.";
  if (/YOUR-/.test(SUPABASE_URL + SUPABASE_ANON_KEY)) return "SUPABASE_URL atau SUPABASE_ANON_KEY di config.js masih placeholder.";
  if (!/^https?:\/\/\S+[^\s/]$/.test(SUPABASE_URL)) return `SUPABASE_URL tidak valid: "${SUPABASE_URL}". Formatnya https://xxxx.supabase.co tanpa spasi dan tanpa "/" di akhir.`;
  if (/^sb_secret_/.test(SUPABASE_ANON_KEY)) return "Itu secret key. Di browser pakai anon/publishable key saja.";
  if (!/^(eyJ|sb_publishable_)/.test(SUPABASE_ANON_KEY)) return "SUPABASE_ANON_KEY tidak dikenali. Anon key diawali eyJ… atau sb_publishable_… dan harus tersalin utuh.";
  try { if (JSON.parse(atob(SUPABASE_ANON_KEY.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role") return "Itu service_role key, JANGAN dipakai di browser. Pakai anon key."; } catch (_) {}
  return "";
})();
if (cfgProblem) {
  const el = document.createElement("p");
  el.className = "card err center";
  el.textContent = cfgProblem;
  document.getElementById("app").replaceChildren(el);
  throw new Error(cfgProblem);
}
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ok = (r) => { if (r.error) throw r.error; return r.data; };
const TZ = "Asia/Jakarta";
const fmtDT = (d) => new Date(d).toLocaleString("id-ID", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const fmtD = (d) => new Date(d + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const hhmm = (t) => String(t).slice(0, 5);
const todayName = new Date().toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long" }).replace(/^./, (c) => c.toUpperCase());
const todayISO = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
const state = { user: null, profile: null, abs: [], hari: todayName, tab: "belum" };

const ICON = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  jadwal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  tugas: '<path d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9"/>',
  absen: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
};
const svg = (k, n = 22) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const TABS = [["#/", "Beranda", "home"], ["#/jadwal", "Jadwal", "jadwal"], ["#/tugas", "Tugas", "tugas"], ["#/absensi", "Absensi", "absen"]];
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const STATUS = { hadir: "Hadir", izin: "Izin", sakit: "Sakit", alpa: "Alpa" };
const SKEL = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';

function shell(content) {
  const cur = location.hash || "#/";
  const nav = TABS.map(([h, l, i]) => `<a href="${h}" ${cur === h ? 'aria-current="page"' : ""}>${svg(i)}<span>${l}</span></a>`).join("");
  const me = state.profile;
  $("#app").innerHTML = `<header class="top"><div class="logo">P</div><b class="brand">Portal Kelas</b><nav class="nav-top">${nav}</nav>
    <details class="me"><summary aria-label="Menu akun">${esc(me.full_name.trim().charAt(0).toUpperCase())}</summary><div class="pop"><b>${esc(me.full_name)}</b><span class="muted">NIM ${esc(me.nim)}${me.kelas ? " · " + esc(me.kelas.nama) : ""}</span><button class="btn ghost" id="out">Keluar</button></div></details></header>
    <main>${content}</main><nav class="nav-bottom">${nav}</nav>`;
  $("#out").onclick = () => db.auth.signOut();
}

// ===== Data =====
const jadwalQ = () => db.from("jadwal").select("*, matkul(nama, dosen_nama)").order("jam_mulai").then(ok);
const tugasQ = async () => {
  const [t, s] = await Promise.all([
    db.from("tugas").select("*, matkul(nama)").order("deadline").then(ok),
    db.from("tugas_status").select("tugas_id, status").eq("user_id", state.user.id).then(ok),
  ]);
  const map = Object.fromEntries(s.map((x) => [x.tugas_id, x.status]));
  return t.map((x) => ({ ...x, status: map[x.id] || "belum" }));
};
const absQ = async () => {
  const rows = await db.from("absensi").select("status, keterangan, pertemuan(tanggal, pertemuan_ke, matkul(nama))").eq("user_id", state.user.id).then(ok);
  return rows.sort((a, b) => (b.pertemuan?.tanggal || "").localeCompare(a.pertemuan?.tanggal || ""));
};
const isToday = (j) => (j.tanggal_spesifik ? j.tanggal_spesifik === todayISO : j.hari === todayName);
const rekap = (rows) => {
  const c = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
  rows.forEach((r) => { c[r.status]++; });
  return { ...c, total: rows.length, persen: rows.length ? Math.round((c.hadir / rows.length) * 100) : null };
};

// ===== Tampilan =====
const rel = (d) => {
  const h = Math.round((new Date(d) - Date.now()) / 36e5);
  if (h < 0) return -h < 24 ? "Telat" : `Telat ${Math.floor(-h / 24)} hari`;
  return h < 24 ? `${h} jam lagi` : `${Math.round(h / 24)} hari lagi`;
};
const empty = (t, sub) => `<div class="card empty"><b>${t}</b><span class="muted" style="font-size:.88rem">${sub}</span></div>`;
const ring = (p) => `<div class="ring" style="--p:${p || 0}"><b>${p === null ? "–" : p + "%"}</b></div>`;
const jadwalCard = (j) => `<div class="card row"><div class="when"><b>${hhmm(j.jam_mulai)}</b><span>${hhmm(j.jam_selesai)}</span></div><div class="grow"><div class="t">${esc(j.matkul?.nama)}</div><div class="muted">${[j.ruangan, j.matkul?.dosen_nama].filter(Boolean).map(esc).join(" · ")}</div></div>${j.is_reschedule ? '<span class="tag dark">Pindah jadwal</span>' : ""}</div>`;
const tugasCard = (t) => {
  const late = t.status === "belum" && new Date(t.deadline) < new Date();
  return `<div class="card row ${t.status === "selesai" ? "done" : ""}"><button class="check" data-tid="${t.id}" data-s="${t.status}" aria-label="Tandai selesai"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></button><div class="grow"><div class="t">${esc(t.judul)}</div><div class="muted">${esc(t.matkul?.nama)} · ${fmtDT(t.deadline)}</div></div><span class="tag ${late ? "dark" : ""}">${t.status === "selesai" ? "Selesai" : rel(t.deadline)}</span></div>`;
};

async function beranda() {
  const [j, t, a] = await Promise.all([jadwalQ(), tugasQ(), absQ()]);
  const tgl = new Date().toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  const hariIni = j.filter(isToday), buka = t.filter((x) => x.status === "belum"), r = rekap(a);
  return `<section class="hero"><p>${esc(state.profile.full_name)}${state.profile.kelas ? " · " + esc(state.profile.kelas.nama) : ""}</p><h1>${tgl}</h1>
      <div class="chips"><span>${hariIni.length} kelas hari ini</span><span>${buka.length} tugas aktif</span></div></section>
    <div class="grid2"><section><h2>Kelas hari ini</h2>${hariIni.map(jadwalCard).join("") || empty("Gak ada kelas", "Hari ini bebas, nikmatin aja.")}</section>
    <section><h2>Tugas terdekat <a href="#/tugas">Lihat semua</a></h2>${buka.slice(0, 3).map(tugasCard).join("") || empty("Semua beres", "Gak ada tugas yang menunggu.")}</section></div>
    <section><h2>Kehadiran <a href="#/absensi">Detail</a></h2><div class="card row">${ring(r.persen)}<div class="grow"><div class="t">${r.persen === null ? "Belum ada data" : r.persen + "% hadir"}</div><div class="muted">${r.hadir} hadir dari ${r.total} pertemuan</div></div></div></section>`;
}

async function jadwalV() {
  const j = await jadwalQ();
  const list = j.filter((x) => !x.tanggal_spesifik && x.hari === state.hari);
  const khusus = j.filter((x) => x.tanggal_spesifik).sort((a, b) => a.tanggal_spesifik.localeCompare(b.tanggal_spesifik));
  return `<h1 style="margin-top:12px">Jadwal</h1>
    <div class="seg">${HARI.map((h) => `<button data-hari="${h}" class="${h === state.hari ? "on" : ""}">${h.slice(0, 3)}${h === todayName ? "<i></i>" : ""}</button>`).join("")}</div>
    ${list.map(jadwalCard).join("") || empty("Gak ada kelas", `${state.hari} kosong.`)}
    ${khusus.length ? `<h2>Jadwal khusus</h2>${khusus.map((x) => `<p class="muted" style="margin:6px 4px">${fmtD(x.tanggal_spesifik)}</p>${jadwalCard(x)}`).join("")}` : ""}`;
}

async function tugasV() {
  const t = await tugasQ();
  const buka = t.filter((x) => x.status === "belum"), beres = t.filter((x) => x.status === "selesai");
  const list = state.tab === "belum" ? buka : beres;
  return `<h1 style="margin-top:12px">Tugas</h1>
    <div class="seg"><button data-tab="belum" class="${state.tab === "belum" ? "on" : ""}">Belum<span>${buka.length}</span></button><button data-tab="selesai" class="${state.tab === "selesai" ? "on" : ""}">Selesai<span>${beres.length}</span></button></div>
    ${list.map(tugasCard).join("") || (state.tab === "belum" ? empty("Semua beres", "Gak ada tugas yang menunggu.") : empty("Belum ada", "Tugas yang kamu selesaiin muncul di sini."))}`;
}

async function absensiV() {
  state.abs = await absQ();
  const r = rekap(state.abs);
  return `<h1 style="margin-top:12px">Absensi</h1>
    <div class="card row" style="margin-top:14px">${ring(r.persen)}<div class="grow"><div class="t">${r.persen === null ? "Belum ada data" : r.persen + "% hadir"}</div><div class="muted">dari ${r.total} pertemuan</div></div>${state.abs.length ? '<button class="btn ghost" id="csv">CSV</button>' : ""}</div>
    <div class="stats">${Object.keys(STATUS).map((k) => `<div><b>${r[k]}</b><span class="muted">${STATUS[k]}</span></div>`).join("")}</div>
    <h2>Riwayat</h2>${state.abs.map((x) => `<div class="card row"><div class="grow"><div class="t">${esc(x.pertemuan?.matkul?.nama)}</div><div class="muted">${x.pertemuan ? fmtD(x.pertemuan.tanggal) : ""}${x.pertemuan?.pertemuan_ke ? " · pertemuan " + x.pertemuan.pertemuan_ke : ""}${x.keterangan ? " · " + esc(x.keterangan) : ""}</div></div><span class="tag ${x.status === "hadir" ? "ok" : x.status === "alpa" ? "dark" : ""}">${STATUS[x.status]}</span></div>`).join("") || empty("Belum ada riwayat", "Absensi dari PJ akan muncul di sini.")}`;
}

// ===== Login & ganti password =====
let kelasList = null;
async function authV(mode = "masuk") {
  const reg = mode === "daftar";
  let kelasErr = "";
  if (reg) {
    const r = await db.from("kelas").select("id, nama, angkatan").order("nama");
    kelasList = r.data || [];
    if (r.error) kelasErr = "Gagal memuat daftar kelas: " + r.error.message;
    else if (!kelasList.length) kelasErr = "Belum ada kelas di database, hubungi pengurus";
  }
  $("#app").innerHTML = `<form class="login" id="f" novalidate><div class="logo">P</div>
    <h1>${reg ? "Buat akun" : "Masuk"}</h1>
    <p class="muted">${reg ? "Isi datamu sekali, setelah itu masuk pakai NIM" : "Pakai NIM dan kata sandimu"}</p>
    <div class="seg"><button type="button" data-auth="masuk" class="${reg ? "" : "on"}">Masuk</button><button type="button" data-auth="daftar" class="${reg ? "on" : ""}">Daftar</button></div>
    ${reg ? '<label>Nama lengkap<input name="nama" autocomplete="name" required></label>' : ""}
    <label>NIM<input name="nim" inputmode="numeric" autocomplete="username" required></label>
    ${reg ? `<label>Kelas<select name="kelas" required><option value="">Pilih kelas</option>${kelasList.map((k) => `<option value="${k.id}">${esc(k.nama)}</option>`).join("")}</select></label>
    <label>Email aktif<input name="email" type="email" autocomplete="email" required></label>` : ""}
    <label>Kata sandi<input name="pw" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required></label>
    ${reg ? '<label>Ulangi kata sandi<input name="pw2" type="password" autocomplete="new-password" required></label>' : ""}
    <p class="note" id="msg" role="alert" ${kelasErr ? "" : "hidden"}>${esc(kelasErr)}</p>
    <button class="btn block" id="go" ${kelasErr ? "disabled" : ""}>${reg ? "Daftar" : "Masuk"}</button></form>`;
  document.querySelectorAll("[data-auth]").forEach((b) => (b.onclick = () => authV(b.dataset.auth)));
  const say = (m) => { const n = $("#msg"); n.textContent = m; n.hidden = !m; $("#go").disabled = false; };
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    $("#go").disabled = true;
    const f = Object.fromEntries(new FormData(e.target));
    const nim = f.nim.trim(), email = `${nim}@${NIM_DOMAIN}`;
    if (!reg) {
      const { error } = await db.auth.signInWithPassword({ email, password: f.pw });
      return error ? say("NIM atau kata sandi salah") : null;
    }
    const bad = !f.nama.trim() ? "Nama lengkap wajib diisi" : !/^\d{6,20}$/.test(nim) ? "NIM harus angka, 6 sampai 20 digit" : !f.kelas ? "Pilih kelasmu dulu" : !/^\S+@\S+\.\S+$/.test(f.email) ? "Email belum valid" : f.pw.length < 8 ? "Kata sandi minimal 8 karakter" : f.pw !== f.pw2 ? "Kata sandi tidak sama" : "";
    if (bad) return say(bad);
    const { data, error } = await db.auth.signUp({ email, password: f.pw, options: { data: { full_name: f.nama.trim(), nim, kelas_id: f.kelas, email_asli: f.email.trim() } } });
    if (error) return say(/already registered/i.test(error.message) ? "NIM ini sudah punya akun. Coba masuk, atau hubungi pengurus kelas kalau kamu belum pernah daftar"
      : /Database error/i.test(error.message) ? "Akun gagal disimpan di database (NIM sudah dipakai, atau trigger pendaftaran bermasalah)" : error.message);
    if (!data.session) say("Akun dibuat tapi belum aktif, hubungi pengurus kelas");
  };
}

function gantiV(msg = "") {
  $("#app").innerHTML = `<form class="login" id="f"><h1>Ganti kata sandi</h1><p class="muted">Biar akunmu aman, ganti kata sandi bawaan dulu ya.</p>
    <label>Kata sandi baru (min. 8 karakter)<input name="pw" type="password" minlength="8" autocomplete="new-password" required></label>
    ${msg ? `<p class="card err" style="margin-top:14px">${esc(msg)}</p>` : ""}
    <button class="btn block" style="margin-top:20px">Simpan</button></form>`;
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ password: new FormData(e.target).get("pw") });
    if (error) return gantiV(error.message);
    await db.rpc("mark_password_changed");
    state.profile.must_change_password = false;
    route();
  };
}

// ===== Router & boot =====
const VIEWS = { "#/": beranda, "#/jadwal": jadwalV, "#/tugas": tugasV, "#/absensi": absensiV };
async function route(quiet) {
  if (!quiet) shell(SKEL);
  try { shell(await (VIEWS[location.hash || "#/"] || beranda)()); }
  catch (e) { shell(`<div class="card err">Gagal memuat data: ${esc(e.message)}</div>`); }
}

async function go() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { state.user = state.profile = null; return authV(); }
  state.user = session.user;
  try {
    if (!state.profile) {
      state.profile = ok(await db.from("users").select("full_name, nim, must_change_password, kelas(nama, angkatan)").eq("id", state.user.id).single());
    }
  } catch (e) { return $("#app").innerHTML = `<p class="card err center">Akunmu belum terdaftar di sistem kelas. (${esc(e.message)})</p>`; }
  if (state.profile.must_change_password) return gantiV();
  route();
}

document.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-hari],[data-tab]");
  if (c) { if (c.dataset.hari) state.hari = c.dataset.hari; if (c.dataset.tab) state.tab = c.dataset.tab; return route(true); }
  const b = e.target.closest("[data-tid]");
  if (b) {
    b.disabled = true;
    const status = b.dataset.s === "selesai" ? "belum" : "selesai";
    const { error } = await db.from("tugas_status").upsert({ tugas_id: b.dataset.tid, user_id: state.user.id, status, updated_at: new Date().toISOString() }, { onConflict: "tugas_id,user_id" });
    if (error) alert("Gagal menyimpan: " + error.message);
    return route(true);
  }
  if (e.target.id === "csv") {
    const rows = [["Matkul", "Tanggal", "Pertemuan", "Status", "Keterangan"], ...state.abs.map((x) => [x.pertemuan?.matkul?.nama, x.pertemuan?.tanggal, x.pertemuan?.pertemuan_ke, x.status, x.keterangan])];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `absensi-${state.profile.nim}.csv`;
    a.click();
  }
});

window.addEventListener("hashchange", () => { if (state.profile && !state.profile.must_change_password) route(); });
db.auth.onAuthStateChange((ev, s) => {
  if (ev === "SIGNED_OUT" || (ev === "SIGNED_IN" && s?.user.id !== state.user?.id)) setTimeout(go, 0);
});
go();