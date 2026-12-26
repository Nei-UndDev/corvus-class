// Klien Supabase tunggal. Nilai SUPABASE_URL / SUPABASE_ANON_KEY dibaca dari config.js (script biasa).
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";

const problem = (() => {
  if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined")
    return "config.js belum terbaca. Cek: nama file persis config.js (bukan config.js.txt) dan letaknya satu folder dengan file .html.";
  if (/YOUR-/.test(SUPABASE_URL + SUPABASE_ANON_KEY)) return "SUPABASE_URL atau SUPABASE_ANON_KEY di config.js masih placeholder.";
  if (!/^https?:\/\/\S+[^\s/]$/.test(SUPABASE_URL)) return `SUPABASE_URL tidak valid: "${SUPABASE_URL}". Formatnya https://xxxx.supabase.co tanpa spasi dan tanpa "/" di akhir.`;
  if (/^sb_secret_/.test(SUPABASE_ANON_KEY)) return "Itu secret key. Di browser pakai anon/publishable key saja.";
  if (!/^(eyJ|sb_publishable_)/.test(SUPABASE_ANON_KEY)) return "SUPABASE_ANON_KEY tidak dikenali. Anon key diawali eyJ… atau sb_publishable_….";
  try { if (JSON.parse(atob(SUPABASE_ANON_KEY.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role") return "Itu service_role key, JANGAN dipakai di browser."; } catch (_) {}
  return "";
})();
if (problem) throw new Error(problem);

export const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
