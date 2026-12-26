import { db } from "../supabase.js";
import { requireUser, signOut, TERMS_VERSION } from "../auth.js";
import { pesanError } from "../ui.js";

const ctx = await requireUser({ allowIncomplete: true, allowNoTerms: true });
if (ctx.profile.terms_version === TERMS_VERSION) location.replace("beranda.html");
else {
  document.getElementById("app").innerHTML = `<form class="auth login-card" id="f" novalidate><div class="brand"><span class="mark">C</span>Corvus Class</div>
    <h1>Sebelum mulai</h1><p class="lead">Corvus Class menyimpan namamu, NIM, kelas, tanggal lahir, kota asal, kehadiran, dan status tugasmu. Baca dulu dua halaman ini.</p>
    <ul class="legal-links"><li><a href="terms.html" target="_blank" rel="noopener">Ketentuan Layanan<span aria-hidden="true">↗</span></a></li><li><a href="privacy.html" target="_blank" rel="noopener">Kebijakan Privasi<span aria-hidden="true">↗</span></a></li></ul>
    <label class="agree"><input type="checkbox" name="setuju" id="setuju"><span>Aku sudah baca dan setuju dengan Ketentuan Layanan dan Kebijakan Privasi.</span></label>
    <p class="note" id="msg" role="alert" hidden></p>
    <button class="btn block" id="go" disabled>Setuju dan lanjut</button>
    <button class="btn quiet block" type="button" id="out">Keluar</button></form>`;
  const go = document.getElementById("go"), msg = document.getElementById("msg");
  const say = (m) => { msg.textContent = m; msg.hidden = !m; };
  document.getElementById("setuju").onchange = (e) => { go.disabled = !e.target.checked; };
  document.getElementById("out").onclick = signOut;
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    if (!document.getElementById("setuju").checked) return say("Centang dulu kalau kamu setuju");
    go.disabled = true;
    const { error } = await db.rpc("accept_terms", { p_version: TERMS_VERSION });
    if (error) { go.disabled = false; return say(pesanError(error)); }
    location.replace("beranda.html");
  };
}
