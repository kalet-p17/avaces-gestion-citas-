import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../providers/useAuth";

export function ProtectedRoute({
  children,
  requiredRoles = null,
  requiredPermission = null,
  requiredPermissions = null,
  fallback = "/login",
}) {
  const { user, profile, loading, hasRole, hasPermission, hasAnyPermission, signOut } = useAuth();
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

  // Si el usuario está autenticado pero el perfil no cargó, mostrar error
  // en vez de pantalla blanca
  if (user && !profile && !loading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          gap: "1rem",
          padding: "2rem",
          textAlign: "center",
        }}
      >
        <p style={{ fontSize: "1.1rem", color: "#666" }}>
          No se pudo cargar tu perfil. Esto puede deberse a un problema de conexión.
        </p>
        <div style={{ display: "flex", gap: "1rem" }}>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "0.5rem 1.5rem",
              backgroundColor: "#39a900",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            Reintentar
          </button>
          <button
            onClick={signOut}
            style={{
              padding: "0.5rem 1.5rem",
              backgroundColor: "#ef4444",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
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
