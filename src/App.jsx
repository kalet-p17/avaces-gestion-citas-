import { AppRoutes } from "./routes/AppRoutes";
import { SessionTimeoutWarning } from "./shared/components/SessionTimeoutWarning";
import { NotificationsProvider } from "./providers/NotificationsProvider";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";
// import { useReminders } from "./shared/hooks/useReminders";

function App() {
  // useReminders(); // Deshabilitado: la función RPC 'trigger_reminders' no existe en Supabase.
                    // Para habilitar, crear la función en Supabase y descomentar.

  return (
    <ErrorBoundary>
      <NotificationsProvider>
        <AppRoutes />
        <SessionTimeoutWarning />
      </NotificationsProvider>
    </ErrorBoundary>
  );
}

export default App;
