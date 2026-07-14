import { useEffect, useState } from "react";
import { useAuth } from "../../../providers/useAuth";
import { supabase } from "../../../lib/supabase";
import { toast } from "sonner";
import { LogOut, Users, Clock } from "lucide-react";

export default function SessionManagement() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessionInfo();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSessionInfo = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Get current session info
      const {
        data: { session },
      } = await supabase.auth.getSession();

      // We don't have a direct way to list all sessions via client,
      // so we'll show current session and provide global sign out
      const currentSession = session
        ? [
            {
              id: session.access_token.substring(0, 10) + "...",
              ip: "Esta ubicación", // In a real app, you'd track this
              userAgent: navigator.userAgent,
              createdAt: new Date(session.created_at * 1000),
              updatedAt: new Date(session.expires_at * 1000),
              isCurrent: true,
            },
          ]
        : [];

      setSessions(currentSession);
    } catch (error) {
      console.error("Error loading session info:", error);
      toast.error("No se pudo cargar la información de sesión");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOutEverywhere = async () => {
    if (!window.confirm("¿Está seguro de que quiere cerrar sesión en todos los dispositivos?")) {
      return;
    }
    try {
      // Sign out from all sessions
      await supabase.auth.signOut({ scope: "global" });
      toast.success("Se ha cerrado sesión en todos los dispositivos");
      // Redirect to login (handled by AuthProvider on signOut)
    } catch (error) {
      console.error("Error signing out everywhere:", error);
      toast.error("No se pudo cerrar sesión en todos los dispositivos");
    }
  };

  const handleSignOutCurrent = async () => {
    if (!window.confirm("¿Está seguro de que quiere cerrar sesión en este dispositivo?")) {
      return;
    }
    try {
      await supabase.auth.signOut();
      toast.success("Se ha cerrado sesión en este dispositivo");
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error("No se pudo cerrar sesión");
    }
  };

  if (loading) {
    return (
      <div className="session-management-page">
        <div className="session-management-header">
          <h1>Gestión de Sesiones</h1>
        </div>
        <div className="session-management-content">
          <p>Cargando información de sesión...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="session-management-page">
      <div className="session-management-header">
        <h1>Gestión de Sesiones</h1>
        <p>
          Administre sus sesiones activas y cierre sesión en dispositivos que no
          reconozca.
        </p>
      </div>

      <div className="session-management-content">
        {sessions.length === 0 ? (
          <div className="empty-state">
            <Clock className="empty-state-icon" />
            <p>No hay sesiones activas</p>
          </div>
        ) : (
          <>
            <div className="session-list">
              {sessions.map((session) => (
                <div key={session.id} className="session-card">
                  <div className="session-header">
                    <Users className="session-icon" />
                    <span>
                      {session.isCurrent ? "Esta sesión" : "Otra sesión"}
                    </span>
                  </div>
                  <div className="session-details">
                    <p>
                      <strong>Dispositivo:</strong> {session.userAgent}
                    </p>
                    <p>
                      <strong>Ubicación:</strong> {session.ip}
                    </p>
                    <p>
                      <strong>Iniciada:</strong> {new Date(
                        session.createdAt
                      ).toLocaleString()}
                    </p>
                    <p>
                      <strong>Expira:</strong> {new Date(
                        session.updatedAt
                      ).toLocaleString()}
                    </p>
                  </div>
                  {!session.isCurrent && (
                    <button
                      onClick={() => {
                        // In a real implementation, we would terminate this specific session
                        // For now, we'll just show a message
                        toast.info(
                          "Para terminar esta sesión, cierre sesión en todos los dispositivos"
                        );
                      }}
                      className="btn-link"
                    >
                      Terminar esta sesión
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="session-actions">
              <button
                onClick={handleSignOutCurrent}
                className="btn-secondary"
              >
                Cerrar sesión en este dispositivo
              </button>
              <button
                onClick={handleSignOutEverywhere}
                className="btn-danger"
              >
                Cerrar sesión en todos los dispositivos
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}