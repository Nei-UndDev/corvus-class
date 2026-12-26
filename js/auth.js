import { db } from "./supabase.js";

export const CAMPUS_DOMAIN = "mhs.unesa.ac.id";
export const TERMS_VERSION = "2026-12-25"; // naikkan saat terms.html / privacy.html berubah: semua pengguna diminta setuju lagi
const forever = () => new Promise(() => {}); // menahan modul selagi browser pindah halaman

export function signInWithGoogle({ campusOnly = true } = {}) {
  const queryParams = { prompt: "select_account" };
  if (campusOnly) queryParams.hd = CAMPUS_DOMAIN; // hanya petunjuk di pemilih akun; penegakan ada di database
  return db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: new URL("beranda.html", location.href).href, queryParams },
  });
}

export async function signOut() {
  await db.auth.signOut();
  location.replace("index.html");
}

function fatal(msg) {
  const app = document.getElementById("app");
  app.innerHTML = `<div class="auth"><p class="note"></p><button class="btn block" id="out">Keluar</button></div>`;
  app.querySelector(".note").textContent = msg;
  app.querySelector("#out").onclick = signOut;
}

const ROLE_LABEL = { admin: "Admin", ketua_kelas: "Ketua kelas", pj_matkul: "PJ matkul" };
export const roleLabels = (ctx) => Object.keys(ROLE_LABEL).filter((r) => ctx.roles.includes(r)).map((r) => ROLE_LABEL[r]);

// Penjaga halaman: wajib login, wajib setuju ketentuan (kecuali allowNoTerms), wajib onboarding selesai (kecuali allowIncomplete).
// need: "manage" = admin / ketua kelas / PJ matkul, "admin" = hanya admin. Lainnya diarahkan ke beranda.
export async function requireUser({ allowIncomplete = false, allowNoTerms = false, need = null } = {}) {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { location.replace("index.html"); await forever(); }
  const uid = session.user.id;
  const p = await db.from("users").select("full_name, nim, kelas_id, onboarded_at, terms_version, kelas(nama, angkatan)").eq("id", uid).maybeSingle();
  if (p.error) throw p.error;
  if (!p.data) { fatal("Akunmu belum punya profil di sistem kelas. Hubungi pengurus kelas."); await forever(); }
  const r = await db.from("user_roles").select("role, matkul_id").eq("user_id", uid);
  if (r.error) throw r.error;
  const roles = [...new Set(r.data.map((x) => x.role))];
  const pjMatkul = new Set(r.data.filter((x) => x.role === "pj_matkul").map((x) => x.matkul_id));
  const isAdmin = roles.includes("admin"), isKetua = roles.includes("ketua_kelas");
  const ctx = { user: session.user, profile: p.data, roles, isAdmin, isKetua, pjMatkul, canManage: isAdmin || isKetua || pjMatkul.size > 0 };
  if (p.data.terms_version !== TERMS_VERSION && !allowNoTerms) { location.replace("setuju.html"); await forever(); }
  if (!p.data.onboarded_at && !allowIncomplete) { location.replace("onboarding.html"); await forever(); }
  const allowed = need === "admin" ? ctx.isAdmin : need === "manage" ? ctx.canManage : true;
  if (!allowed) { location.replace("beranda.html"); await forever(); }
  return ctx;
}
