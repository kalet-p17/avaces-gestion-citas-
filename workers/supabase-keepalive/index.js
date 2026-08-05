// Cloudflare Worker (solo-cron) para keep-alive de Supabase en plan gratuito.
// Evita que la base de datos se pause tras 7 días sin actividad externa.
// Usa SOLO la anon key (no es secreto, viaja en el frontend). NUNCA la service_role key.

// Valores públicos (anon key viaja en el frontend de todas formas).
const SUPABASE_URL = "https://ammhntxpbtgloswvswkf.supabase.co";
const ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtbWhudHhwYnRnbG9zd3Zzd2tmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyNjQ3MDcsImV4cCI6MjA5Mjg0MDcwN30.QnX4ciOvviKKLrTZsEoH_VJP8wI5p1khv9i6SYSaVM0";
// Tabla pública pequeña y legible con la anon key (verificado: HTTP 200).
const PING_TABLE = "roles";

export default {
  async scheduled(_event, _env, _ctx) {
    const url = `${SUPABASE_URL}/rest/v1/${PING_TABLE}?select=id&limit=1`;

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          apikey: ANON_KEY,
          Authorization: `Bearer ${ANON_KEY}`,
          "Content-Type": "application/json",
        },
      });

      const body = await res.text();
      console.log(
        `[supabase-keepalive] ${url} -> HTTP ${res.status} | body: ${body.slice(0, 200)}`
      );

      if (res.status !== 200) {
        console.error(
          `[supabase-keepalive] FALLO: status ${res.status} (esperado 200)`
        );
      } else {
        console.log(
          "[supabase-keepalive] OK: Supabase respondió 200, keep-alive exitoso."
        );
      }
    } catch (err) {
      console.error(`[supabase-keepalive] ERROR de red: ${err.message}`);
    }
  },
};
