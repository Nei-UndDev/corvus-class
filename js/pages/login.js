import { db } from "../supabase.js";
import { signInWithGoogle, CAMPUS_DOMAIN } from "../auth.js";

const { data: { session } } = await db.auth.getSession();
if (session) location.replace("beranda.html");
else {
  // Supabase mengirim error lewat URL kalau pendaftaran ditolak (mis. bukan email kampus)
  const q = new URLSearchParams(location.hash.slice(1) || location.search);
  const denied = q.get("error_description") || q.get("error");
  document.getElementById("app").innerHTML = `<div class="auth login-card"><div class="brand"><span class="mark">C</span>Corvus Class</div>
    <h1>Masuk</h1>
    <p class="lead">Jadwal, tugas, dan absensi kelas dalam satu tempat. Masuk pakai email kampus ya.</p>
    ${denied ? `<p class="note" role="alert">Masuk ditolak. Pakai email kampus (NIM@${CAMPUS_DOMAIN}).</p>` : ""}
    <button class="btn block" id="g">Masuk dengan email kampus</button>
    <button class="btn alt block" id="a">Masuk sebagai admin</button>
    <p class="hint">Akun admin memakai email yang sudah didaftarkan khusus.</p>
    <p class="hint">Dengan lanjut, kamu sudah membaca <a href="terms.html">Ketentuan Layanan</a> dan <a href="privacy.html">Kebijakan Privasi</a>.</p></div>`;
  document.getElementById("g").onclick = () => signInWithGoogle({ campusOnly: true });
  document.getElementById("a").onclick = () => signInWithGoogle({ campusOnly: false });
}
