import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../providers/useAuth";

export function ProtectedRoute({
  children,
  requiredRoles = null,
  requiredPermission = null,
  requiredPermissions = null,
  fallback = "/login",
}) {
  const { user, profile, loading, error, hasRole, hasPermission, hasAnyPermission, signOut, fetchProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          gap: "1rem",
        }}
      >
        <div className="spinner" />
        <p>Cargando sesión...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={fallback} state={{ from: location }} replace />;
  }

  // Si el usuario está autenticado pero el perfil aún no carga,
  // permitir que la app funcione (con datos limitados).
  //莫 verificar permisos si no hay perfil - el usuario puede navegar
  // y el perfil se cargará en background.
  if (!profile) {
    // Si hay error de perfil, mostrar banner pero no bloquear
    return (
      <>
        {error && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              backgroundColor: "#fef3c7",
              borderBottom: "1px solid #f59e0b",
              padding: "0.75rem 1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              zIndex: 9999,
            }}
          >
            <span style={{ color: "#92400e", fontSize: "0.875rem" }}>
              {error || "Cargando perfil... Algunas funciones pueden estar limitadas."}
            </span>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                onClick={() => fetchProfile(user.id)}
                style={{
                  padding: "0.25rem 0.75rem",
                  backgroundColor: "#39a900",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "0.75rem",
                }}
              >
                Reintentar
              </button>
              <button
                onClick={signOut}
                style={{
                  padding: "0.25rem 0.75rem",
                  backgroundColor: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "0.75rem",
                }}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
        {children}
      </>
    );
  }

  // Verificar por permiso único
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Verificar por múltiples permisos (al menos uno)
  if (requiredPermissions && !hasAnyPermission(requiredPermissions)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Verificar por roles (compatibilidad)
  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
