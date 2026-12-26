// Ubah error Supabase/jaringan jadi kalimat yang bisa ditindaklanjuti pengguna.
export function pesanError(e) {
  console.error(e);
  const m = String(e?.message || e || "");
  if (e?.code === "P0001") return m; // pesan yang sengaja ditulis di fungsi database untuk pengguna
  if (e?.code === "42501" || /row-level security|permission denied/i.test(m)) return "Kamu tidak punya izin untuk itu.";
  if (/failed to fetch|networkerror|load failed/i.test(m)) return "Koneksi bermasalah. Cek internet lalu coba lagi.";
  if (/jwt|refresh token|not authenticated/i.test(m)) return "Sesimu habis. Muat ulang lalu masuk lagi.";
  if (e?.code === "23505" || /duplicate key/i.test(m)) return "Data itu sudah ada.";
  return "Ada kendala di server. Coba lagi sebentar.";
}
