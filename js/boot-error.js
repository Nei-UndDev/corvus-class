// Tampilkan error script/file di layar (kalau tidak, halaman cuma diam di "Memuat…")
const show = (msg) => {
  const a = document.getElementById("app");
  if (!a || a.querySelector("form, main, .err")) return;
  const p = document.createElement("p");
  p.className = "card err center";
  p.textContent = msg;
  a.replaceChildren(p);
};
addEventListener("error", (e) => show("Script bermasalah: " + (e.message || "gagal memuat " + (e.target && (e.target.src || e.target.href)))), true);
addEventListener("unhandledrejection", (e) => show("Gagal memuat: " + (e.reason && e.reason.message ? e.reason.message : e.reason)));
