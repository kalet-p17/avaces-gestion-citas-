import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Configuración de Vite para el proyecto de gestión de citas
 * Incluye proxy para evitar errores CORS en redes con firewalls restrictivos
 */
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/sb/": {
        target: "https://ammhntxpbtgloswvswkf.supabase.co",
        changeOrigin: true,
        secure: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/sb\//, ""),
      },
    },
  },
});