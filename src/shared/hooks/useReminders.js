import { useEffect, useRef, useCallback, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/useAuth";

const REMINDER_INTERVAL = 30 * 60 * 1000; // 30 minutos

/**
 * Hook que ejecuta periódicamente la función de recordatorios
 * de citas (24h, 2h, 30min antes).
 *
 * Usa Supabase RPC para ejecutar la lógica en servidor.
 * Solo ejecuta si el usuario está autenticado.
 *
 * Si la función RPC no existe (404) o falla, se desactiva
 * automáticamente para no spammer la consola.
 */
export function useReminders() {
  const { user } = useAuth();
  const intervalRef = useRef(null);
  const failedRef = useRef(false);

  const [lastRun, setLastRun] = useState(null);

  const executeReminders = useCallback(async () => {
    if (!user || failedRef.current) return;

    try {
      const { data, error } = await supabase.rpc("trigger_reminders");

      if (error) {
        // Cualquier error = función no disponible, desactivar silenciosamente
        failedRef.current = true;
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        return;
      }

      setLastRun(new Date());

      if (data && data.duration_ms) {
        console.log(
          `[Recordatorios] Ejecutado en ${data.duration_ms}ms`,
        );
      }
    } catch {
      // Error de red o 404 - función no disponible, desactivar silenciosamente
      failedRef.current = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user || failedRef.current) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Ejecutar inmediatamente al autenticarse
    executeReminders(); // eslint-disable-line react-hooks/set-state-in-effect

    // Configurar intervalo cada 30 minutos
    intervalRef.current = setInterval(executeReminders, REMINDER_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [user, executeReminders]);

  return {
    lastRun,
    executeReminders,
  };
}
