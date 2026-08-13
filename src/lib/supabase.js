import { createClient } from "@supabase/supabase-js";

const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// En desarrollo usamos el proxy de Vite (/sb) para evitar errores de CORS
// en redes con proxys/firewalls restrictivos. En producción usamos la URL real.
const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseUrl =
  import.meta.env.DEV && typeof window !== "undefined"
    ? `${window.location.origin}/sb`
    : rawUrl;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Faltan variables de entorno Supabase");
}

// storageKey fijo según el ref del proyecto para conservar la sesión
// aunque cambiemos la URL base (proxy en dev).
const PROJECT_REF = import.meta.env.VITE_SUPABASE_PROJECT_REF;

if (!PROJECT_REF) {
  throw new Error("Falta la variable de entorno VITE_SUPABASE_PROJECT_REF");
}

// Singleton: almacenar en globalThis para sobrevivir a HMR de Vite
// Sin esto, cada hot-reload crea un nuevo cliente que roba el navigator lock
const globalKey = "__supabase_client__";

if (!globalThis[globalKey]) {
  globalThis[globalKey] = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
      storageKey: `sb-${PROJECT_REF}-auth-token`,
    },
    global: {
      headers: {
        "x-app-name": "gestion-citas",
      },
    },
  });
}

export const supabase = globalThis[globalKey];

/**
 * Limpia cualquier sesión huérfana del storage.
 * Llamar cuando se detecte un problema de sesión.
 */
export const cleanOrphanedSession = async () => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      const { error } = await supabase.auth.getUser();
      if (error) {
        console.warn("Sesión huérfana detectada, limpiando...");
        await supabase.auth.signOut({ scope: "local" });
        return true;
      }
    }
    return false;
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    return true;
  }
};
