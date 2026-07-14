import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../providers/useAuth";
import { useTheme } from "../../providers/ThemeProvider";
import { NotificationBell } from "./NotificationBell";
import {
  LayoutDashboard,
  Calendar,
  BarChart3,
  Users,
  LogOut,
  User,
  Menu,
  X,
  Moon,
  Sun,
  ClipboardList,
  MessageCircle,
  FileText,
  Settings,
} from "lucide-react";

const ROLE_LABELS = {
  APRENDIZ: "Aprendiz",
  PSICOLOGIA: "Psicología",
  ENFERMERIA: "Enfermería",
  TRABAJO_SOCIAL: "Trabajo Social",
  COORDINACION: "Coordinación",
  SUPERADMIN: "Superadmin",
};

export function Sidebar() {
  const { user, profile, signOut, isAdmin, isCoordination, isProfessional, isAprendiz } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const sidebarRef = useRef(null);
  const closeRef = useRef(null);

  // Close sidebar on route change
  useEffect(() => {
    setOpen(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, [location.pathname]);

  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  // Focus trap for sidebar
  useEffect(() => {
    if (open && closeRef.current) {
      closeRef.current.focus();
    }
  }, [open]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const navItems = [];

  if (isAprendiz()) {
    navItems.push({ to: "/dashboard", icon: LayoutDashboard, label: "Mis Citas" });
  }
  if (isProfessional()) {
    navItems.push({ to: "/professional", icon: Calendar, label: "Gestión de Citas" });
    navItems.push({ to: "/instructor", icon: ClipboardList, label: "Instructor" });
  }
  if (isCoordination()) {
    navItems.push({ to: "/coordination", icon: BarChart3, label: "Dashboard" });
    navItems.push({ to: "/activities", icon: ClipboardList, label: "Actividades" });
  }
  if (isAdmin()) {
    navItems.push({ to: "/admin", icon: Users, label: "Administración" });
    navItems.push({ to: "/activities", icon: ClipboardList, label: "Actividades" });
    navItems.push({ to: "/session-management", icon: Settings, label: "Sesiones" });
  }
  navItems.push({ to: "/chat", icon: MessageCircle, label: "Chat" });
  navItems.push({ to: "/pqrs", icon: FileText, label: "PQRS" });
  navItems.push({ to: "/profile", icon: User, label: "Mi Perfil" });

  const roleName = ROLE_LABELS[profile?.roles?.name] || profile?.roles?.name || "";
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <>
      {/* Mobile top bar */}
      <header className="mobile-topbar" role="banner">
        <button
          className="mobile-menu-btn"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú de navegación"
          aria-expanded={open}
          aria-controls="sidebar-navigation"
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        <div className="mobile-topbar-brand">
          <img src="/logoSena.png" alt="SENA" className="sidebar-logo" aria-hidden="true" />
          <span>SENA Bienestar</span>
        </div>

        <div className="mobile-topbar-actions">
          <NotificationBell />
          <div className="mobile-topbar-avatar" aria-hidden="true">
            {initials}
          </div>
        </div>
      </header>

      {/* Overlay */}
      <div
        className={`sidebar-overlay ${open ? "active" : ""}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`sidebar ${open ? "open" : ""}`}
        id="sidebar-navigation"
        role="navigation"
        aria-label="Menú principal"
      >
        <div className="sidebar-brand">
          <img src="/logoSena.png" alt="SENA" className="sidebar-logo" aria-hidden="true" />
          <span className="sidebar-title">SENA Bienestar</span>
          <button
            ref={closeRef}
            className="sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <ul role="list" style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.25rem" }}>
            {navItems.map((item) => (
              <li key={item.to} role="listitem">
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "active" : ""}`
                  }
                  aria-current={({ isActive }) => isActive ? "page" : undefined}
                >
                  <item.icon size={20} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar" aria-hidden="true">{initials}</div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{profile?.full_name || user?.email}</span>
              <span className="sidebar-user-role">{roleName}</span>
            </div>
          </div>

          <div className="sidebar-actions">
            <NotificationBell />
            <button
              className="sidebar-theme-toggle"
              onClick={toggleTheme}
              title={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
              aria-label={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
            >
              {theme === "light" ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            </button>
            <button
              className="sidebar-logout"
              onClick={signOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}
