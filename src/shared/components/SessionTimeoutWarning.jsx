import { useEffect, useState } from "react";
import { useAuth } from "../../providers/useAuth";
import { toast } from "sonner";
import { Clock, LogOut } from "lucide-react";

const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutos
const WARNING_MS = 5 * 60 * 1000; // Aviso 5 minutos antes

export function SessionTimeoutWarning() {
  const { user, signOut } = useAuth();
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    if (!user) return;

    let warningTimer = null;
    let timeoutTimer = null;

    const resetTimers = () => {
      setShowWarning(false);
      clearTimeout(warningTimer);
      clearTimeout(timeoutTimer);

      warningTimer = setTimeout(() => {
        setShowWarning(true);
        toast.warning("Tu sesión expirará en 5 minutos por inactividad");
      }, TIMEOUT_MS - WARNING_MS);

      timeoutTimer = setTimeout(() => {
        signOut();
        toast.error("Sesión expirada por inactividad");
      }, TIMEOUT_MS);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => document.addEventListener(event, resetTimers));
    resetTimers();

    return () => {
      events.forEach((event) =>
        document.removeEventListener(event, resetTimers),
      );
      clearTimeout(warningTimer);
      clearTimeout(timeoutTimer);
    };
  }, [user, signOut]);

  if (!showWarning || !user) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 20,
        right: 20,
        background: "#fef3c7",
        border: "1px solid #f59e0b",
        borderRadius: 8,
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        zIndex: 9999,
      }}
    >
      <Clock size={20} color="#f59e0b" />
      <span style={{ fontSize: 14, color: "#92400e" }}>
        Tu sesión expirará pronto por inactividad.
      </span>
      <button
        onClick={() => {
          setShowWarning(false);
          signOut();
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          background: "#ef4444",
          color: "white",
          border: "none",
          borderRadius: 4,
          padding: "4px 8px",
          cursor: "pointer",
          fontSize: 13,
        }}
      >
        <LogOut size={14} />
        Cerrar sesión
      </button>
    </div>
  );
}
