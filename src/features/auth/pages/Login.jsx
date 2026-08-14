import { useState } from "react";
import { useAuth } from "../../../providers/useAuth";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  LogOut,
  ChevronRight,
  CalendarCheck,
  ClipboardList,
  FileText,
  Clock,
  Calendar,
  BarChart3,
  Activity,
  TrendingUp,
  Users,
  Shield,
  Settings,
  AlertCircle,
} from "lucide-react";

const ROLE_CONFIG = {
  APRENDIZ: {
    label: "Aprendiz",
    description: "Gestiona tus citas de bienestar del SENA",
    color: "#39a900",
    route: "/dashboard",
    quickActions: [
      { label: "Agendar Cita", icon: CalendarCheck, route: "/dashboard" },
      { label: "Mis Citas", icon: ClipboardList, route: "/dashboard" },
      { label: "Historial", icon: FileText, route: "/dashboard" },
    ],
  },
  PSICOLOGIA: {
    label: "Psicología",
    description: "Acompañamiento psicológico a aprendices",
    color: "#39a900",
    route: "/professional",
    quickActions: [
      { label: "Citas Pendientes", icon: Clock, route: "/professional" },
      { label: "Calendario", icon: Calendar, route: "/calendar" },
      { label: "Historial", icon: FileText, route: "/clinical-history" },
    ],
  },
  ENFERMERIA: {
    label: "Enfermería",
    description: "Servicios de enfermería y atención en salud",
    color: "#39a900",
    route: "/professional",
    quickActions: [
      { label: "Citas Pendientes", icon: Clock, route: "/professional" },
      { label: "Calendario", icon: Calendar, route: "/calendar" },
      { label: "Historial", icon: FileText, route: "/clinical-history" },
    ],
  },
  TRABAJO_SOCIAL: {
    label: "Trabajo Social",
    description: "Acompañamiento social y seguimiento",
    color: "#39a900",
    route: "/professional",
    quickActions: [
      { label: "Citas Pendientes", icon: Clock, route: "/professional" },
      { label: "Calendario", icon: Calendar, route: "/calendar" },
      { label: "Historial", icon: FileText, route: "/clinical-history" },
    ],
  },
  COORDINACION: {
    label: "Coordinación",
    description: "Supervisa métricas y gestión del bienestar",
    color: "#39a900",
    route: "/coordination",
    quickActions: [
      { label: "Dashboard", icon: BarChart3, route: "/coordination" },
      { label: "Calendario", icon: Calendar, route: "/calendar" },
      { label: "Actividades", icon: Activity, route: "/coordination" },
    ],
  },
  SUPERADMIN: {
    label: "Super Administrador",
    description: "Control total del sistema",
    color: "#39a900",
    route: "/admin",
    quickActions: [
      { label: "Gestionar Usuarios", icon: Users, route: "/admin" },
      { label: "Dashboard", icon: BarChart3, route: "/admin" },
      { label: "Configuración", icon: Settings, route: "/admin" },
    ],
  },
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { signIn, signOut, error, profile, user } = useAuth();
  const navigate = useNavigate();

  // El botón vuelve a "Iniciar Sesión" si el contexto reporta un error
  // (p. ej. perfil no encontrado tras autenticar), en lugar de quedar
  // colgado en "Accediendo...".
  const isSubmitting = submitted && !error;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const result = await signIn(email, password);
    if (result.success) {
      // Login exitoso - redirigir al dashboard inmediatamente.
      // El perfil se cargará en background.
      const dashboardRoute = profile?.roles?.name
        ? ROLE_CONFIG[profile.roles.name]?.route || "/dashboard"
        : "/dashboard";
      navigate(dashboardRoute, { replace: true });
    } else {
      setSubmitted(false);
    }
  };

  const roleKey = profile?.roles?.name;
  const roleConfig = roleKey ? ROLE_CONFIG[roleKey] : null;

  const handleEnterDashboard = (route) => {
    navigate(route);
  };

  const handleLogout = async () => {
    await signOut();
    setSubmitted(false);
    setEmail("");
    setPassword("");
  };

  // Pantalla post-login
  if (user && roleConfig) {
    return (
      <div className="sena-login-page">
        <div className="sena-login-container">
          {/* Header */}
          <div className="sena-header">
            <div className="sena-brand">
              <img src="/logoSena.png" alt="SENA" className="brand-heart" />
              <span>SENA Bienestar</span>
            </div>
            <button className="sena-logout-btn" onClick={handleLogout}>
              <LogOut size={14} />
              Salir
            </button>
          </div>

          {/* Card principal */}
          <div className="sena-welcome-card">
            <div className="sena-welcome-hero">
              <div className="sena-hero-icon">
                <img src="/logoSena.png" alt="SENA" />
              </div>
              <span className="sena-role-badge">{roleConfig.label}</span>
              <h1>Bienvenido, {profile.full_name}</h1>
              <p>{roleConfig.description}</p>
            </div>

            {/* Acciones */}
            <div className="sena-actions">
              {roleConfig.quickActions.map((action) => (
                <button
                  key={action.label}
                  className="sena-action-btn"
                  onClick={() => handleEnterDashboard(action.route)}
                >
                  <action.icon size={18} />
                  <span>{action.label}</span>
                  <ChevronRight size={16} className="sena-arrow" />
                </button>
              ))}
            </div>

            {/* Botón principal */}
            <button
              className="sena-enter-btn"
              onClick={() => handleEnterDashboard(roleConfig.route)}
            >
              Entrar al Panel
              <ArrowRight size={18} />
            </button>
          </div>

          <p className="sena-footer-text">
            Servicio Nacional de Aprendizaje — SENA
          </p>
        </div>
      </div>
    );
  }

  // Loading
  if (user && !roleConfig && submitted) {
    return (
      <div className="sena-login-page">
        <div className="sena-login-container">
          <div className="sena-loading">
            <Loader2 size={28} className="spin" />
            <span>Cargando perfil...</span>
          </div>
        </div>
      </div>
    );
  }

  // Formulario de login
  return (
    <div className="sena-login-page">
      <div className="sena-login-container">
        {/* Header de marca */}
        <div className="sena-login-header">
          <div className="sena-login-logo">
          <div className="sena-logo-circle">
            <img src="/logoSena.png" alt="SENA" />
          </div>
            <div className="sena-logo-text">
              <span className="sena-name">SENA</span>
              <span className="sena-subtitle">BIENESTAR</span>
            </div>
          </div>
          <p className="sena-tagline">
            Sistema de Gestión de Citas y Bienestar
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="sena-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Formulario */}
        <form className="sena-form" onSubmit={handleSubmit}>
          <div className="sena-field">
            <label htmlFor="sena-email">Correo Electrónico</label>
            <div className="sena-input-wrapper">
              <Mail size={18} className="sena-input-icon" />
              <input
                id="sena-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@soy.sena.edu.co"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="sena-field">
            <label htmlFor="sena-password">Contraseña</label>
            <div className="sena-input-wrapper">
              <Lock size={18} className="sena-input-icon" />
              <input
                id="sena-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="sena-toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="sena-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="spin" />
                Accediendo...
              </>
            ) : (
              <>
                Iniciar Sesión
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Links */}
        <div className="sena-links">
          <Link to="/forgot-password" className="sena-link">
            ¿Olvidaste tu contraseña?
          </Link>
          <span className="sena-divider-text">·</span>
          <Link to="/register" className="sena-link">
            Crear cuenta
          </Link>
        </div>

        {/* Footer */}
        <p className="sena-login-footer">
          © 2026 SENA — Servicio Nacional de Aprendizaje
        </p>
      </div>
    </div>
  );
}
