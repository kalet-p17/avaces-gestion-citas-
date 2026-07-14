import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy a Supabase para evitar errores de CORS en redes restringidas
    // (proxies/firewalls que bloquean el preflight OPTIONS/PATCH).
    // El navegador habla con localhost y Vite reenvía a supabase.co.
    proxy: {
      "/sb": {
        target: "https://ammhntxpbtgloswvswkf.supabase.co",
        changeOrigin: true,
        secure: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/sb/, ""),
      },
    },
  },
});

