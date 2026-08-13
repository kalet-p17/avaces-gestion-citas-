import { useState, useEffect, useRef, useMemo, useCallback, memo, startTransition } from "react";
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

const NavItem = memo(function NavItem({ item }) {
  return (
    <li role="listitem">
      <NavLink
        to={item.to}
        className={({ isActive }) =>
          `sidebar-link ${isActive ? "active" : ""}`
        }
        aria-current={({ isActive }) => (isActive ? "page" : undefined)}
      >
        <item.icon size={20} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    </li>
  );
});

export function Sidebar() {
  const { user, profile, signOut, isAdmin, isCoordination, isProfessional, isAprendiz } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const location = useLocation();
  const sidebarRef = useRef(null);
  const closeRef = useRef(null);
  const touchStartX = useRef(0);
  const touchCurrentX = useRef(0);
  const isDragging = useRef(false);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setIsSwiping(false);
  }, []);

  const handleClose = useCallback(() => {
    setIsSwiping(true);
    setOpen(false);
    setTimeout(() => setIsSwiping(false), 300);
  }, []);

  const handleToggleTheme = useCallback(() => toggleTheme(), [toggleTheme]);
  const handleSignOut = useCallback(() => signOut(), [signOut]);

  // Gestos táctiles para cerrar el sidebar con swipe izquierda
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const handleTouchStart = (e) => {
      if (!open) return;
      touchStartX.current = e.touches[0].clientX;
      isDragging.current = false;
    };

    const handleTouchMove = (e) => {
      if (!open) return;
      touchCurrentX.current = e.touches[0].clientX;
      const diffX = touchStartX.current - touchCurrentX.current;

      // Solo permitir swipe hacia la izquierda para cerrar
      if (diffX > 10) {
        isDragging.current = true;
        const translateX = Math.min(0, -diffX);
        sidebar.style.transform = `translateX(${translateX}px)`;
        sidebar.style.transition = 'none';
      }
    };

    const handleTouchEnd = () => {
      if (!open || !isDragging.current) return;

      const diffX = touchStartX.current - touchCurrentX.current;
      sidebar.style.transition = '';

      // Si el swipe es suficientemente largo, cerrar el sidebar
      if (diffX > 80) {
        handleClose();
      } else {
        // Si no, restaurar la posición
        sidebar.style.transform = '';
      }

      isDragging.current = false;
    };

    sidebar.addEventListener('touchstart', handleTouchStart, { passive: true });
    sidebar.addEventListener('touchmove', handleTouchMove, { passive: true });
    sidebar.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      sidebar.removeEventListener('touchstart', handleTouchStart);
      sidebar.removeEventListener('touchmove', handleTouchMove);
      sidebar.removeEventListener('touchend', handleTouchEnd);
    };
  }, [open, handleClose]);

  // Limpiar estilos inline del sidebar cuando se cierra
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;
    if (!open) {
      sidebar.style.transform = '';
      sidebar.style.transition = '';
    }
  }, [open]);

  useEffect(() => {
    startTransition(() => setOpen(false));
  }, [location.pathname]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    if (open && closeRef.current) {
      closeRef.current.focus();
    }
  }, [open]);
  useEffect(() => {
    if (open) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
    } else {
      const scrollY = document.body.style.top;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      }
    }
    return () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
    };
  }, [open]);

  const navSections = useMemo(() => {
    const sections = [];

    if (isAprendiz()) {
      sections.push({
        label: "Principal",
        items: [{ to: "/dashboard", icon: LayoutDashboard, label: "Mis Citas" }],
      });
    }
    if (isProfessional()) {
      sections.push({
        label: "Principal",
        items: [
          { to: "/professional", icon: Calendar, label: "Gestión de Citas" },
          { to: "/instructor", icon: ClipboardList, label: "Instructor" },
        ],
      });
    }
    if (isCoordination()) {
      sections.push({
        label: "Principal",
        items: [
          { to: "/coordination", icon: BarChart3, label: "Dashboard" },
          { to: "/activities", icon: ClipboardList, label: "Actividades" },
        ],
      });
    }
    if (isAdmin()) {
      sections.push({
        label: "Principal",
        items: [
          { to: "/admin", icon: Users, label: "Administración" },
          { to: "/activities", icon: ClipboardList, label: "Actividades" },
          { to: "/session-management", icon: Settings, label: "Sesiones" },
        ],
      });
    }

    const commsItems = [
      { to: "/chat", icon: MessageCircle, label: "Chat" },
      { to: "/pqrs", icon: FileText, label: "PQRS" },
    ];
    sections.push({ label: "Comunicación", items: commsItems });

    const accountItems = [{ to: "/profile", icon: User, label: "Mi Perfil" }];
    sections.push({ label: "Cuenta", items: accountItems });

    return sections;
  }, [isAdmin, isCoordination, isProfessional, isAprendiz]);

  const roleName = ROLE_LABELS[profile?.roles?.name] || profile?.roles?.name || "";
  const initials = profile?.full_name
    ? profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <>
      <header className="mobile-topbar" role="banner">
        <button
          className="mobile-menu-btn"
          onClick={handleOpen}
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

      <div
        className={`sidebar-overlay ${open ? "active" : ""}`}
        onClick={handleClose}
        aria-hidden="true"
      />

      <aside
        ref={sidebarRef}
        className={`sidebar ${open ? "open" : ""} ${isSwiping ? "swiping" : ""}`}
        id="sidebar-navigation"
        role="navigation"
        aria-label="Menú principal"
        aria-hidden={!open}
      >
        <div className="sidebar-brand">
          <img src="/logoSena.png" alt="SENA" className="sidebar-logo" aria-hidden="true" />
          <span className="sidebar-title">SENA Bienestar</span>
          <button
            ref={closeRef}
            className="sidebar-close"
            onClick={handleClose}
            aria-label="Cerrar menú"
            tabIndex={open ? 0 : -1}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <ul role="list">
            {navSections.map((section, sectionIndex) => (
              <li key={section.label} className="sidebar-section" role="listitem">
                {sectionIndex > 0 && <div className="sidebar-divider" aria-hidden="true" />}
                <span className="sidebar-section-label" aria-hidden="true">
                  {section.label}
                </span>
                <ul role="list" className="sidebar-section-items">
                  {section.items.map((item) => (
                    <NavItem key={item.to} item={item} />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar-wrapper">
              <div className="sidebar-avatar" aria-hidden="true">
                {initials}
              </div>
              <span className="sidebar-status-dot" aria-label="En línea" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name" title={profile?.full_name || user?.email}>
                {profile?.full_name || user?.email}
              </span>
              <span className="sidebar-user-role">{roleName}</span>
            </div>
          </div>

          <div className="sidebar-actions">
            <NotificationBell />
            <button
              className="sidebar-theme-toggle"
              onClick={handleToggleTheme}
              title={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
              aria-label={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
            >
              {theme === "light" ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            </button>
            <button
              className="sidebar-logout"
              onClick={handleSignOut}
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
