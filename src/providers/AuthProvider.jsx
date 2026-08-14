import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

/**
 * MAP: Permisos del rol JSONB -> Permisos de ruta
 * MANTENIMIENTO: Cuando se añade un nuevo permiso en la BD,
 * actualizar este mapa y las rutas ProtectedRoute.
 */
const PERMISSION_MAP = {
  /** Ver sus propias citas (aprendiz) */
  view_own_appointments: "appointments.view_own",
  /** Crear citas (aprendiz) */
  create_appointments: "appointments.create",
  /** Cancelar sus propias citas (aprendiz) */
  cancel_own_appointments: "appointments.cancel_own",
  /** Inscribirse en actividades (aprendiz) */
  enroll_activities: "activities.enroll",
  /** Ver citas de la dependencia (profesional/coord) */
  view_appointments: "appointments.view_dependency",
  /** Gestionar citas (confirmar, completar, cancelar) */
  manage_appointments: "appointments.manage",
  /** Crear novedades (profesional/coord/admin) */
  create_novelties: "novelties.create",
  /** Ver todos los reportes (coord/admin) */
  view_reports: "reports.view_all",
  /** Gestionar actividades (coord/admin) */
  manage_activities: "activities.manage",
  /** Aprobar solicitudes (coord) */
  approve_requests: "appointments.manage",
  /** Ver todas las citas (admin) */
  view_all_appointments: "appointments.view_all",
};

/**
 * LIMPIAR TOKENS CORRUPTOS DEL localStorage
 * Supabase se encarga del refresh automáticamente; solo limpiamos tokens realmente inválidos.
 * 
 * Patrón: eliminamos en lugar de acumular keys para remover (mejor performance, sin race conditions).
 */
function cleanStaleAuth() {
  const keys = Object.keys(localStorage);

  for (const key of keys) {
    const isSupabaseAuth =
      (key.startsWith("sb-") && key.endsWith("-auth-token")) ||
      key === "supabase.auth.token";

    if (!isSupabaseAuth) continue;

    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue; // sin datos: saltar, no abortar el loop

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // Token JSON corrupto: eliminar inmediatamente
        localStorage.removeItem(key);
        continue;
      }

      // Token sin access_token: token inválido, remover
      if (!parsed.access_token) {
        localStorage.removeItem(key);
        continue;
      }

      // Token expirado hace más de 1 hora (margen generoso para refresh automático)
      // NO eliminar tokens que están por expirar - Supabase los refresca proactivamente
      const expiresAt = parsed.expires_at;
      if (expiresAt && expiresAt * 1000 < Date.now() - 3600_000) {
        localStorage.removeItem(key);
        continue;
      }
    } catch {
      // Error leyendo la key: ignorar, no eliminar (puede ser transitorio)
      // El próximo ciclo de limpieza intentará nuevamente
    }
  }
}

// Timeout wrapper para promesas
/**
 * Wrapper de promesa con timeout controlado.
 * Evita que una operación bloqueada infinite-loop con el UI.
 * 
 * @param promise - La promesa a ejecutar
 * @param ms - Milisegundos máximo de espera
 * @param label - Etiqueta para logging (aparece en console.warn si timeout)
 * @returns Resolved promise or rejects with timeout error
 */
function withTimeout(promise, ms, label = "Operación") {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} tardó más de ${ms}ms`)), ms),
    ),
  ]);
}

// Determina si un error es de RED (timeout/conexión) o de lock y no de autenticación.
// Los errores de red/lock NO deben cerrar la sesión del usuario.
/**
 * Determina si un error es de RED (timeout/conexión) o de lock y no de autenticación.
 * Los errores de red/lock NO deben cerrar la sesión del usuario.
 * 
 * Patrones reconocidos:
 * - "tardó más de Xms" - timeout operacional
 * - "failed to fetch" / "networkerror" - fallo de red
 * - "network request failed" - error de request
 * - "load failed" - fallo de carga
 * - "timeout" - timeout general
 * - "NavigatorLock|lock.*was released| stole it" - bloqueos de session/storage
 * 
 * NOTA: Los errores que coincidan con estos patrones se tratan como transitorios
 * y NO provocan signout forzado del usuario, permitiendo reintentos naturales.
 */
function isNetworkErrorLike(err) {
  if (!err) return false;
  const msg = err.message || String(err);
  return /tardó más de|failed to fetch|networkerror|network request failed|load failed|timeout|NavigatorLock|lock.*was released| stole it/i.test(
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

  const handleAuthError = useCallback(async (err) => {
    clearAuth();
    // Lock errors are transient - don't signOut on the server
    if (err && isNetworkErrorLike(err)) {
      return;
    }
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (signOutErr) {
      console.warn("AuthProvider: Error cerrando sesión:", signOutErr.message);
    }
  }, [clearAuth]);

  /**
 * FETCH: Cargar perfil de usuario desde Supabase.
 * 
 * PATRÓN: Carga permisos base del rol (JSONB) + permisos granulares desde
 * role_permissions table. Si falla la segunda por red, se conservan los base.
 * 
 * TIMEOUT: 15s configurado para evitar bloqueos en conexiones lentas.
 * ERROR HANDLING:
 * - Red/timeout: NO cerrar sesión, permitir reintento (show error UI)
 * - Perfil no encontrado (maybeSingle null): sesión válida pero sin perfil
 *   -> Mostrar mensaje "contacta al administrador"
 * - Error autenticación: cerrar sesión y limpiar
 * - Cualquier otro error inesperado: cerrar sesión
 * 
 * FLOW:
 * 1. Cargar permisos base del rol desde profiles.roles.permissions (JSONB)
 * 2. Cargar permisos granulares desde role_permissions table
 * 3. Combinar y establecer en state.permissions
 * 4. Si role_permissions falla: conservar solo los base (degradación graceful)
 */
  const fetchProfile = useCallback(async (userId) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    try {
      // SELECT explícito en vez de * para reducir payload y latencia.
      // Solo traemos los campos que el UI realmente necesita.
      const { data, error: profileError } = await withTimeout(
        supabase
          .from("profiles")
          .select(`
            id, full_name, document_number, email, phone,
            role_id, dependency_id, avatar_url, is_active,
            roles (name, permissions),
            dependencies(name)
          `)
          .eq("id", userId)
          .maybeSingle(),
        15_000,
        "fetchProfile",
      );

      if (!mountedRef.current) return;

      if (profileError || !data) {
        // Error de RED (timeout/conexión): NO cerrar sesión, dejar reintentar.
        if (isNetworkErrorLike(profileError)) {
          console.warn(
            "Perfil: error de red al cargar perfil para",
            userId,
            "- se reintentará sin cerrar sesión",
          );
          // Establecer error pero NO bloquear la UI - el usuario puede reintentar
          if (mountedRef.current) {
            setError(
              "No se pudo cargar tu perfil (problema de conexión). " +
                "Verifica tu internet o que el proyecto de Supabase esté activo.",
            );
          }
          return;
        }

        // Perfil no encontrado (maybeSingle retorna null): sesión válida pero sin perfil.
        if (!data && !profileError) {
          console.warn("Perfil no encontrado para:", userId, "- usuario sin perfil asignado");
          if (mountedRef.current) {
            setError(
              "Tu cuenta no tiene un perfil asignado. " +
                "Contacta al administrador para que cree tu perfil.",
            );
          }
          return;
        }

        // Error de autenticación/perfil inexistente: sí cerrar sesión.
        console.error("Error de perfil para:", userId, profileError);
        await handleAuthError(profileError);
        return;
      }

      if (!data.is_active) {
        console.error("Usuario desactivado:", userId);
        await handleAuthError();
        return;
      }

      // Actualizar last_login (fire-and-forget, no bloquea el flujo)
      supabase
        .from("profiles")
        .update({ last_login: new Date().toISOString() })
        .eq("id", userId)
        .then(({ error }) => {
          if (error) console.warn("No se pudo actualizar last_login:", error.message);
        });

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
          15_000,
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
      if (!mountedRef.current) return;

      // Error de RED/timeout: NO cerrar sesión, permitir reintento.
      if (isNetworkErrorLike(err)) {
        console.warn(
          "fetchProfile: timeout/error de red, NO se cierra sesión:",
          err.message,
        );
        // Establecer error pero NO bloquear la UI
        setError(
          "No se pudo cargar tu perfil (problema de conexión). " +
            "Verifica tu internet o que el proyecto de Supabase esté activo, " +
            "e inténtalo de nuevo.",
        );
        return;
      }

      // Error inesperado (no es de red): log y cerrar sesión.
      console.error("Error cargando perfil:", err);
      await handleAuthError(err);
    } finally {
      fetchingRef.current = false;
    }
  }, [handleAuthError]);

  /**
   * SESSION CHECK: Validar sesión del usuario al montar y en cambios de auth.
   * 
   * PATRÓN: 
   * 1. cleanStaleAuth() - limpiar tokens corruptos antes de verificar
   * 2. Obtener sesión con timeout generoso (12s)
   * 3. Validar token con supabase.auth.getUser() (12s)
   * 4. Si sesión inválida: limpiar y mostrar login
   * 5. Si sesión válida: fetchProfile(userId)
   * 
   * MANEJO DE TIMEOUTS:
   * - getSession: 12s - si falla, intentar usar caché local
   * - getUser: 12s - si falla, usar usuario de sesión cacheada
   * - fetchProfile: 15s - errors de red no cierran sesión
   * 
   * RECUPERACIÓN DE SESIÓN:
   * - Cuando falla la red, intentamos leer directamente de localStorage
   * - Si hay usuario válido en cache, lo usamos para cargar el perfil
   * - Esto permite que la app funcione incluso con problemas de red
   * 
   * EVENTOS onAuthStateChange gestionados:
   * - SIGNED_IN: cargar perfil nuevo
   * - SIGNED_OUT: limpiar auth completo
   * - TOKEN_REFRESHED: actualizar usuario en state
   * - USER_UPDATED: cargar perfil actualizado
   */
  useEffect(() => {
    mountedRef.current = true;

    // Helper: Intentar leer sesión directamente de localStorage
    // Supabase almacena el token con esta estructura:
    // { "access_token": "...", "refresh_token": "...", "expires_at": ..., "user": { ... } }
    const getCachedSession = () => {
      try {
        const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_REF;
        if (!projectRef) return null;
        
        const storageKey = `sb-${projectRef}-auth-token`;
        const raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        
        const parsed = JSON.parse(raw);
        
        // La sesión puede estar en la raíz (formato moderno) o en current_session (formato legacy)
        const session = parsed?.current_session || parsed;
        
        if (!session?.access_token || !session?.user) return null;
        
        // Verificar si el token no está expirado hace más de 1 hora
        if (session.expires_at && session.expires_at * 1000 < Date.now() - 3600_000) {
          return null;
        }
        
        return session;
      } catch {
        return null;
      }
    };

    const checkSession = async () => {
      try {
        // Limpiar tokens corruptos antes de verificar
        cleanStaleAuth();

        // Intentar obtener sesión guardada (con timeout generoso)
        let session;
        try {
          const result = await withTimeout(
            supabase.auth.getSession(),
            12_000,
            "getSession",
          );
          session = result.data?.session;

          if (result.error) {
            console.error("Error obteniendo sesión:", result.error);
            // Sólo limpiar si no es error de red/lock
            if (!isNetworkErrorLike(result.error)) {
              await handleAuthError(result.error);
            return;
            }
          }
        } catch {
          // Timeout: la sesión podría estar en localStorage pero no pudimos leerla
          // Intentar usar lo que haya en localStorage directamente
          console.warn("Timeout obteniendo sesión, intentando usar caché local...");
          const cachedSession = getCachedSession();
          if (cachedSession?.user) {
            console.log("Usando sesión cacheada de localStorage");
            setUser(cachedSession.user);
            // Intentar cargar el perfil (si falla, el usuario al menos ve la UI)
            try {
              await fetchProfile(cachedSession.user.id);
            } catch {
              console.warn("Error cargando perfil desde caché");
            }
            if (mountedRef.current) {
              setLoading(false);
            }
            return;
          }
          // No hay sesión cacheada, mostrar login
          setError(null);
          setLoading(false);
          return;
        }

        if (!session?.user) {
          setError(null);
          setLoading(false);
          return;
        }

        // Validar que el token realmente funciona con Supabase (con timeout)
        let validUser;
        try {
          const userResult = await withTimeout(
            supabase.auth.getUser(),
            12_000,
            "getUser",
          );
          validUser = userResult.data?.user;

          if (userResult.error || !validUser) {
            console.warn("Sesión inválida, limpiando...");
            await handleAuthError(userResult.error);
            return;
          }
        } catch {
          // Timeout validando: intentar usar el usuario de la sesión local
          console.warn("Timeout validando usuario, intentando usar sesión local...");
          validUser = session.user;
          if (!validUser) {
            setError(null);
            setLoading(false);
            return;
          }
        }

        // Sesión válida - establecer usuario y permitir que la UI cargue
        setUser(validUser);
        
        // Importante: establecer loading=false ANTES de fetchProfile
        // para que la UI se renderice mientras el perfil carga en background.
        if (mountedRef.current) {
          setLoading(false);
        }
        
        // Cargar perfil en background, sin bloquear la UI
        fetchProfile(validUser.id).catch(() => {
          console.warn("checkSession: fetchProfile falló, se continuará con datos limitados");
        });
      } catch (err) {
        console.error("Error en checkSession:", err);
        await handleAuthError(err);
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        switch (event) {
          case "SIGNED_IN":
            if (session?.user) {
              setUser(session.user);
              // Cargar perfil en background, sin bloquear la UI.
              // Si falla, el usuario igual puede navegar (con datos limitados).
              fetchProfile(session.user.id).catch(() => {
                console.warn("SIGNED_IN: fetchProfile falló, se_continuará con datos limitados");
              });
            }
            break;

           case "SIGNED_OUT":
            clearAuth();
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
