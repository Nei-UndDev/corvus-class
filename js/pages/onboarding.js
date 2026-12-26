import { db } from "../supabase.js";
import { requireUser, signOut } from "../auth.js";
import { esc, ok, pesanError } from "../ui.js";

const ctx = await requireUser({ allowIncomplete: true });
if (ctx.profile.onboarded_at) location.replace("beranda.html");

const kelas = ok(await db.from("kelas").select("id, nama").order("nama"));
const p = ctx.profile;
const maxTgl = new Date(Date.now() - 14 * 365.25 * 864e5).toISOString().slice(0, 10);
document.getElementById("app").innerHTML = `<form class="auth login-card" id="f" novalidate><div class="brand"><span class="mark">C</span>Corvus Class</div>
  <h1>Lengkapi profil</h1><p class="lead">Sekali aja. Tanggal lahirmu dipakai buat ucapan ulang tahun di kelas.</p>
  <label>Nama lengkap<input name="nama" value="${esc(p.full_name)}" autocomplete="name" required></label>
  <label>NIM<input value="${esc(p.nim || "")}" readonly></label>
  <p class="hint">Diambil otomatis dari email kampusmu.</p>
  <label>Kelas<select name="kelas" required><option value="">Pilih kelas</option>${kelas.map((k) => `<option value="${k.id}">${esc(k.nama)}</option>`).join("")}</select></label>
  <div class="pair">
    <label>Tanggal lahir<input name="tgl" type="date" max="${maxTgl}" required></label>
    <label>Kota asal<input name="kota" autocomplete="address-level2" required></label>
  </div>
  <p class="note" id="msg" role="alert" hidden></p>
  <button class="btn block" id="go">Simpan dan lanjut</button>
  <button class="btn quiet block" type="button" id="out">Keluar</button></form>`;
document.getElementById("out").onclick = signOut;
document.getElementById("f").onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const say = (m) => { const n = document.getElementById("msg"); n.textContent = m; n.hidden = !m; document.getElementById("go").disabled = false; };
  document.getElementById("go").disabled = true;
  if (!f.nama.trim()) return say("Nama lengkap wajib diisi");
  if (!f.kelas) return say("Pilih kelasmu dulu");
  if (!f.tgl) return say("Tanggal lahir wajib diisi");
  if (!f.kota.trim()) return say("Kota asal wajib diisi");
  const { error } = await db.rpc("complete_profile", { p_nama: f.nama, p_kelas: f.kelas, p_tgl: f.tgl, p_kota: f.kota });
  if (error) return say(pesanError(error));
  location.replace("beranda.html");
};
