import { Sidebar } from "./Sidebar";

export function AppLayout({ children }) {
  return (
    <div className="app-layout">
      {/* Skip to main content link for keyboard navigation */}
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar />

      <main className="app-main" id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
