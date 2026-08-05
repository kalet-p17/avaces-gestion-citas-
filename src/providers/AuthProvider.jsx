import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

const PERMISSION_MAP = {
  view_own_appointments: "appointments.view_own",
  create_appointments: "appointments.create",
  cancel_own_appointments: "appointments.cancel_own",
  enroll_activities: "activities.enroll",
  view_appointments: "appointments.view_dependency",
  manage_appointments: "appointments.manage",
  create_novelties: "novelties.create",
  view_reports: "reports.view_all",
  manage_activities: "activities.manage",
  approve_requests: "appointments.manage",
  view_all_appointments: "appointments.view_all",
};

// Limpiar tokens huérfanos de Supabase del localStorage
function cleanStaleAuth() {
  const keys = Object.keys(localStorage);
  const staleKeys = [];

  for (const key of keys) {
    // Buscar TODAS las keys de Supabase (sb-...-auth-token y supabase.auth.token)
    const isSupabaseAuth =
      (key.startsWith("sb-") && key.endsWith("-auth-token")) ||
      key === "supabase.auth.token";

    if (!isSupabaseAuth) continue;

    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        staleKeys.push(key);
        continue;
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        staleKeys.push(key);
        continue;
      }

      // Token corrupto: sin access_token
      if (!parsed.access_token) {
        staleKeys.push(key);
        continue;
      }

      // Token expirado (margen de 60s para refresh)
      const expiresAt = parsed.expires_at;
      if (expiresAt && expiresAt * 1000 < Date.now() - 60_000) {
        staleKeys.push(key);
        continue;
      }

      // Token muy viejo (más de 7 días sin refresh)
      if (parsed.expires_at) {
        const age = Date.now() - parsed.expires_at * 1000;
        if (age > 7 * 24 * 60 * 60 * 1000) {
          staleKeys.push(key);
        }
      }
    } catch {
      staleKeys.push(key);
    }
  }

  staleKeys.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch (err) {
      console.warn("AuthProvider: No se pudo remover key de localStorage:", k, err.message);
    }
  });

  // También limpiar keys PKCE/verifier huérfanas
  for (const key of keys) {
    if (
      key.startsWith("sb-") &&
      (key.endsWith("-auth-pkce-code-verifier") ||
        key.endsWith("-auth-code-verifier"))
    ) {
      try {
        localStorage.removeItem(key);
      } catch (err) {
        console.warn("AuthProvider: No se pudo remover PKCE verifier:", key, err.message);
      }
    }
  }
}

// Timeout wrapper para promesas
function withTimeout(promise, ms, label = "Operación") {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} tardó más de ${ms}ms`)), ms),
    ),
  ]);
}

// Determina si un error es de RED (timeout/conexión) y no de autenticación.
// Los errores de red NO deben cerrar la sesión del usuario.
function isNetworkErrorLike(err) {
  if (!err) return false;
  const msg = err.message || String(err);
  return /tardó más de|failed to fetch|networkerror|network request failed|load failed|timeout/i.test(
    msg,
  );
}

// Proveedor de autenticación y perfil de usuario.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchingRef = useRef(false);
  const mountedRef = useRef(true);

  const clearAuth = useCallback(() => {
    setUser(null);
    setProfile(null);
    setPermissions([]);
    setError(null);
  }, []);

  const handleAuthError = useCallback(async () => {
    clearAuth();
    // Limpiar localStorage de Supabase directamente
    try {
      const keys = Object.keys(localStorage);
      for (const key of keys) {
        if (
          key.startsWith("sb-") ||
          key === "supabase.auth.token"
        ) {
          localStorage.removeItem(key);
        }
      }
    } catch (err) {
      console.warn("AuthProvider: Error limpiando localStorage:", err.message);
    }
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (err) {
      console.warn("AuthProvider: Error cerrando sesión:", err.message);
    }
  }, [clearAuth]);

  const fetchProfile = useCallback(async (userId) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    try {
      const { data, error: profileError } = await withTimeout(
        supabase
          .from("profiles")
          .select(`*, roles (name, permissions), dependencies(name)`)
          .eq("id", userId)
          .single(),
        20_000,
        "fetchProfile",
      );

      if (!mountedRef.current) return;

      if (profileError || !data) {
        // Error de RED (timeout/conexión): NO cerrar sesión, dejar reintentar.
        if (isNetworkErrorLike(profileError) || !profileError) {
          console.warn(
            "Perfil: error de red al cargar perfil para",
            userId,
            "- se reintentará sin cerrar sesión",
          );
          if (mountedRef.current) {
            setError(
              "No se pudo cargar tu perfil (problema de conexión). " +
                "Verifica tu internet o que el proyecto de Supabase esté activo.",
            );
          }
          return;
        }
        // Error de autenticación/perfil inexistente: sí cerrar sesión.
        console.error("Perfil no encontrado para:", userId);
        await handleAuthError();
        return;
      }

      if (!data.is_active) {
        console.error("Usuario desactivado:", userId);
        await handleAuthError();
        return;
      }

      setError(null);
      setProfile(data);

      const allPerms = new Set();

      // Cargar permisos base del rol (JSONB) de inmediato, junto con el perfil,
      // para que la ruta del dashboard sea accesible aunque role_permissions
      // todavía esté cargando (evita redirección a /unauthorized por carrera).
      if (data.roles?.permissions) {
        const jsonbPerms = Array.isArray(data.roles.permissions)
          ? data.roles.permissions
          : [];
        jsonbPerms.forEach((perm) => {
          allPerms.add(perm);
          const mapped = PERMISSION_MAP[perm];
          if (mapped) allPerms.add(mapped);
        });
      }
      setPermissions([...allPerms]);

      // Permisos granulares desde role_permissions (se suman a los base).
      // Si esta consulta falla por red/timeout, se conservan los permisos base.
      try {
        const { data: rolePerms } = await withTimeout(
          supabase
            .from("role_permissions")
            .select("permission_id, permissions!role_permissions_permission_id_fkey(code)")
            .eq("role_id", data.role_id),
          20_000,
          "fetchPermissions",
        );

        if (!mountedRef.current) return;

        if (rolePerms && rolePerms.length > 0) {
          rolePerms.forEach((rp) => {
            if (rp.permissions?.code) {
              allPerms.add(rp.permissions.code);
            } else if (rp.permission_id) {
              allPerms.add(String(rp.permission_id));
            }
          });
          setPermissions([...allPerms]);
        }
      } catch (permErr) {
        console.warn(
          "fetchProfile: falló role_permissions, se conservan los permisos base del rol",
          permErr?.message,
        );
      }
    } catch (err) {
      console.error("Error cargando perfil:", err);
      if (!mountedRef.current) return;

      // Error de RED/timeout: NO cerrar sesión, permitir reintento.
      if (isNetworkErrorLike(err)) {
        console.warn(
          "fetchProfile: timeout/error de red, NO se cierra sesión:",
          err.message,
        );
        setError(
          "No se pudo cargar tu perfil (problema de conexión). " +
            "Verifica tu internet o que el proyecto de Supabase esté activo, " +
            "e inténtalo de nuevo.",
        );
        return;
      }

      // Cualquier otro error inesperado: cerrar sesión.
      await handleAuthError();
    } finally {
      fetchingRef.current = false;
    }
  }, [handleAuthError]);

  useEffect(() => {
    mountedRef.current = true;

    const checkSession = async () => {
      try {
        // Limpiar tokens expirados antes de verificar
        cleanStaleAuth();

        // Intentar obtener sesión guardada (con timeout)
        let session;
        try {
          const result = await withTimeout(
            supabase.auth.getSession(),
            10_000,
            "getSession",
          );
          session = result.data?.session;

          if (result.error) {
            console.error("Error obteniendo sesión:", result.error);
            await handleAuthError();
            return;
          }
        } catch {
          console.warn("Timeout obteniendo sesión, limpiando...");
          await handleAuthError();
          return;
        }

        if (!session?.user) {
          setLoading(false);
          return;
        }

        // Validar que el token realmente funciona con Supabase (con timeout)
        let validUser;
        try {
          const userResult = await withTimeout(
            supabase.auth.getUser(),
            10_000,
            "getUser",
          );
          validUser = userResult.data?.user;

          if (userResult.error || !validUser) {
            console.warn("Sesión inválida, limpiando...");
            await handleAuthError();
            return;
          }
        } catch {
          console.warn("Timeout validando usuario, limpiando...");
          await handleAuthError();
          return;
        }

        // Sesión válida
        setUser(validUser);
        await fetchProfile(validUser.id);
      } catch (err) {
        console.error("Error en checkSession:", err);
        await handleAuthError();
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    // Timeout global: si después de 15s sigue cargando, forzar fin
    const globalTimeout = setTimeout(() => {
      if (mountedRef.current) {
        console.warn("Auth: timeout global alcanzado, forzando fin de carga");
        setLoading(false);
      }
    }, 15_000);

    checkSession().finally(() => clearTimeout(globalTimeout));

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        switch (event) {
          case "SIGNED_IN":
            if (session?.user) {
              setUser(session.user);
              try {
                await fetchProfile(session.user.id);
              } catch {
                console.warn("Error cargando perfil en SIGNED_IN");
              }
            }
            break;

           case "SIGNED_OUT":
            clearAuth();
            // Asegurar limpieza de localStorage al cerrar sesión
            try {
              const keys = Object.keys(localStorage);
              for (const key of keys) {
                if (key.startsWith("sb-") || key === "supabase.auth.token") {
                  localStorage.removeItem(key);
                }
              }
            } catch (err) {
              console.warn("AuthProvider: Error limpiando localStorage en SIGNED_OUT:", err.message);
            }
            break;

          case "TOKEN_REFRESHED":
            if (session?.user) {
              setUser(session.user);
            }
            break;

          case "USER_UPDATED":
            if (session?.user) {
              setUser(session.user);
              try {
                await fetchProfile(session.user.id);
              } catch {
                console.warn("Error cargando perfil en USER_UPDATED");
              }
            }
            break;

          default:
            break;
        }
      },
    );

    return () => {
      mountedRef.current = false;
      listener.subscription.unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const signIn = async (email, password) => {
    try {
      setError(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        console.error("Supabase Auth Error:", error.message, error.status, error);
        throw error;
      }
      return { success: true, data };
    } catch (err) {
      console.error("SignIn catch:", err.message);
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  const signUp = async (email, password, userData) => {
    try {
      setError(null);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: userData.full_name,
            document_number: userData.document_number,
          },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  const signOut = async () => {
    try {
      clearAuth();
      // Limpiar localStorage de Supabase directamente
      try {
        const keys = Object.keys(localStorage);
        for (const key of keys) {
          if (key.startsWith("sb-") || key === "supabase.auth.token") {
            localStorage.removeItem(key);
          }
        }
      } catch (err) {
        console.warn("AuthProvider: Error limpiando localStorage en signOut:", err.message);
      }
      await supabase.auth.signOut({ scope: "global" });
    } catch (err) {
      console.warn("AuthProvider: Error en signOut:", err.message);
      clearAuth();
    }
  };

  const hasRole = (requiredRoles) => {
    if (!profile?.roles?.name) return false;
    if (Array.isArray(requiredRoles)) {
      return requiredRoles.includes(profile.roles.name);
    }
    return profile.roles.name === requiredRoles;
  };

  const hasPermission = (permission) => {
    if (!profile) return false;
    if (profile.roles?.name === "SUPERADMIN") return true;
    if (permissions.includes(permission)) return true;
    if (permissions.includes("*")) return true;
    return false;
  };

  const hasAnyPermission = (perms) => {
    if (!Array.isArray(perms)) return hasPermission(perms);
    return perms.some((p) => hasPermission(p));
  };

  const hasAllPermissions = (perms) => {
    if (!Array.isArray(perms)) return hasPermission(perms);
    return perms.every((p) => hasPermission(p));
  };

  const isAdmin = () => hasRole("SUPERADMIN");
  const isCoordination = () => hasRole(["COORDINACION", "SUPERADMIN"]);
  const isProfessional = () =>
    hasRole(["PSICOLOGIA", "ENFERMERIA", "TRABAJO_SOCIAL"]);
  const isAprendiz = () => hasRole("APRENDIZ");

  const getDashboardRoute = () => {
    if (!profile) return "/login";
    const role = profile.roles?.name;
    switch (role) {
      case "SUPERADMIN": return "/admin";
      case "COORDINACION": return "/coordination";
      case "PSICOLOGIA":
      case "ENFERMERIA":
      case "TRABAJO_SOCIAL": return "/professional";
      case "APRENDIZ": return "/dashboard";
      default: return "/dashboard";
    }
  };

  const value = {
    user,
    profile,
    permissions,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    fetchProfile,
    hasRole,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isCoordination,
    isProfessional,
    isAprendiz,
    getDashboardRoute,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
