import { useState, useEffect } from "react";
import { useAuth } from "../../../providers/useAuth";
import { supabase } from "../../../lib/supabase";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  FileText,
  Building2,
  Shield,
  Save,
  Lock,
  Calendar,
  Clock,
  CheckCircle,
  TrendingUp,
  ChevronRight,
  Activity,
  Bell,
  ClipboardList,
  Heart,
  Users,
  Stethoscope,
  AlertCircle,
  BarChart3,
} from "lucide-react";

const PROFESSIONAL_STATS_QUERY = async (userId) => {
  const [totalApts, pendingApts, completedApts, todayApts, unreadNotifs, patients] = await Promise.all([
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("professional_id", userId),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("professional_id", userId).eq("status", "pending"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("professional_id", userId).eq("status", "completed"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("professional_id", userId).eq("scheduled_date", new Date().toISOString().split("T")[0]),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false),
    supabase.from("appointments").select("user_id", { count: "exact", head: true }).eq("professional_id", userId),
  ]);

  return {
    total_appointments: totalApts.count || 0,
    pending_appointments: pendingApts.count || 0,
    completed_appointments: completedApts.count || 0,
    today_appointments: todayApts.count || 0,
    unread_notifications: unreadNotifs.count || 0,
    total_patients: patients.count || 0,
  };
};

const APRENDIZ_STATS_QUERY = async (userId) => {
  const [totalApts, pendingApts, completedApts, enrolled, unreadNotifs] = await Promise.all([
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "pending"),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "completed"),
    supabase.from("activity_enrollments").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "enrolled"),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false),
  ]);

  return {
    total_appointments: totalApts.count || 0,
    pending_appointments: pendingApts.count || 0,
    completed_appointments: completedApts.count || 0,
    enrolled_activities: enrolled.count || 0,
    unread_notifications: unreadNotifs.count || 0,
  };
};

const PROFESSIONAL_ROLES = ["PSICOLOGIA", "ENFERMERIA", "TRABAJO_SOCIAL"];

const ROLE_COLORS = {
  PSICOLOGIA: { primary: "#8b5cf6", bg: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)", light: "#ede9fe" },
  ENFERMERIA: { primary: "#ec4899", bg: "linear-gradient(135deg, #ec4899 0%, #db2777 100%)", light: "#fce7f3" },
  TRABAJO_SOCIAL: { primary: "#f59e0b", bg: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)", light: "#fef3c7" },
  APRENDIZ: { primary: "#39a900", bg: "linear-gradient(135deg, #39a900 0%, #2d8500 100%)", light: "#d1fae5" },
  COORDINACION: { primary: "#3b82f6", bg: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)", light: "#dbeafe" },
  SUPERADMIN: { primary: "#ef4444", bg: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)", light: "#fee2e2" },
};

export default function ProfilePage() {
  const { user, profile, fetchProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    document_number: "",
    email: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [saving, setSaving] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [stats, setStats] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);

  const roleName = profile?.roles?.name || "";
  const isProfessional = PROFESSIONAL_ROLES.includes(roleName);
  const roleColors = ROLE_COLORS[roleName] || ROLE_COLORS.APRENDIZ;

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || "",
        document_number: profile.document_number || "",
        email: profile.email || user?.email || "",
      });
    }
  }, [profile, user]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.id) return;
      try {
        const statsData = isProfessional
          ? await PROFESSIONAL_STATS_QUERY(user.id)
          : await APRENDIZ_STATS_QUERY(user.id);
        setStats(statsData);

        const { data: appointments } = await supabase
          .from("appointments")
          .select("id, status, scheduled_date, scheduled_time, dependencies(name), profiles!appointments_user_id_fkey(full_name)")
          .eq(isProfessional ? "professional_id" : "user_id", user.id)
          .order("scheduled_date", { ascending: false })
          .limit(5);

        setRecentAppointments(appointments || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [user?.id, isProfessional]);

  // Loading state mientras carga el perfil (después de todos los hooks)
  if (!profile) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Cargando perfil...</p>
      </div>
    );
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: form.full_name,
          document_number: form.document_number,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      toast.success("Perfil actualizado correctamente");
      if (fetchProfile) await fetchProfile(user.id);
    } catch (err) {
      toast.error(err.message || "Error actualizando perfil");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Las contraseñas no coinciden");
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.newPassword,
      });
      if (error) throw error;
      toast.success("Contraseña actualizada correctamente");
      setPasswordForm({ newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message || "Error cambiando contraseña");
    } finally {
      setSavingPassword(false);
    }
  };

  const dependencyName = profile?.dependencies?.name || "Sin asignar";
  const initials = profile?.full_name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

  return (
    <div className="professional-profile-page">
      <div className="profile-hero" style={{ background: roleColors.bg }}>
        <div className="hero-bg-pattern" />
        <div className="hero-content">
          <div className="hero-avatar" style={{ borderColor: "rgba(255,255,255,0.4)" }}>
            <span>{initials}</span>
          </div>
          <div className="hero-info">
            <h1>{profile?.full_name || "Sin nombre"}</h1>
            <p className="hero-email">{user?.email || "Sin email"}</p>
            <div className="hero-badges">
              <span className="hero-badge role">
                <Shield size={12} />
                {roleName.replace("_", " ")}
              </span>
              <span className="hero-badge dep">
                <Building2 size={12} />
                {dependencyName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {stats && (
        <div className="profile-stats-grid">
          {isProfessional ? (
            <>
              <div className="profile-stat-card" onClick={() => navigate("/professional")}>
                <div className="stat-icon-wrap" style={{ background: "#dbeafe", color: "#2563eb" }}>
                  <Calendar size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.total_appointments}</span>
                  <span className="stat-label">Total Citas</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/professional")}>
                <div className="stat-icon-wrap" style={{ background: "#fef3c7", color: "#d97706" }}>
                  <Clock size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.pending_appointments}</span>
                  <span className="stat-label">Pendientes</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/professional")}>
                <div className="stat-icon-wrap" style={{ background: "#d1fae5", color: "#059669" }}>
                  <CheckCircle size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.completed_appointments}</span>
                  <span className="stat-label">Atendidas</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/professional")}>
                <div className="stat-icon-wrap" style={{ background: roleColors.light, color: roleColors.primary }}>
                  <Users size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.today_appointments}</span>
                  <span className="stat-label">Hoy</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>
            </>
          ) : (
            <>
              <div className="profile-stat-card" onClick={() => navigate("/appointments")}>
                <div className="stat-icon-wrap" style={{ background: "#dbeafe", color: "#2563eb" }}>
                  <Calendar size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.total_appointments}</span>
                  <span className="stat-label">Total Citas</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/appointments")}>
                <div className="stat-icon-wrap" style={{ background: "#fef3c7", color: "#d97706" }}>
                  <Clock size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.pending_appointments}</span>
                  <span className="stat-label">Pendientes</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/appointments")}>
                <div className="stat-icon-wrap" style={{ background: "#d1fae5", color: "#059669" }}>
                  <CheckCircle size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.completed_appointments}</span>
                  <span className="stat-label">Completadas</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>

              <div className="profile-stat-card" onClick={() => navigate("/appointments")}>
                <div className="stat-icon-wrap" style={{ background: "#ede9fe", color: "#7c3aed" }}>
                  <Activity size={20} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats.enrolled_activities}</span>
                  <span className="stat-label">Actividades</span>
                </div>
                <ChevronRight size={16} className="stat-arrow" />
              </div>
            </>
          )}
        </div>
      )}

      {isProfessional && recentAppointments.length > 0 && (
        <div className="profile-section recent-appointments-section">
          <div className="section-header">
            <div className="section-title">
              <Clock size={18} style={{ color: roleColors.primary }} />
              <h3>Citas Recientes</h3>
            </div>
            <button className="section-link" onClick={() => navigate("/professional")}>
              Ver todas
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="recent-list">
            {recentAppointments.map((apt) => (
              <div key={apt.id} className="recent-item">
                <div className="recent-icon" style={{ background: roleColors.light, color: roleColors.primary }}>
                  <User size={16} />
                </div>
                <div className="recent-info">
                  <span className="recent-name">{apt.profiles?.full_name || "Sin nombre"}</span>
                  <span className="recent-meta">
                    {new Date(apt.scheduled_date).toLocaleDateString("es-CO")} • {apt.scheduled_time?.slice(0, 5)}
                  </span>
                </div>
                <span className={`recent-status ${apt.status}`}>
                  {apt.status === "pending" ? "Pendiente" : apt.status === "completed" ? "Atendida" : "Confirmada"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="profile-content-grid">
        <div className="profile-card">
          <div className="card-title">
            <User size={18} style={{ color: roleColors.primary }} />
            <h3>Información Personal</h3>
          </div>

          <div className="info-rows">
            <div className="info-row">
              <div className="info-icon"><User size={16} /></div>
              <div className="info-content">
                <span className="info-label">Nombre completo</span>
                <span className="info-value">{profile?.full_name || "Sin nombre"}</span>
              </div>
            </div>
            <div className="info-row">
              <div className="info-icon"><Mail size={16} /></div>
              <div className="info-content">
                <span className="info-label">Correo electrónico</span>
                <span className="info-value">{user?.email || "Sin email"}</span>
              </div>
            </div>
            <div className="info-row">
              <div className="info-icon"><FileText size={16} /></div>
              <div className="info-content">
                <span className="info-label">Documento</span>
                <span className="info-value">{profile?.document_number || "Sin documento"}</span>
              </div>
            </div>
            <div className="info-row">
              <div className="info-icon"><Building2 size={16} /></div>
              <div className="info-content">
                <span className="info-label">Dependencia</span>
                <span className="info-value">{dependencyName}</span>
              </div>
            </div>
            {isProfessional && (
              <div className="info-row">
                <div className="info-icon"><Stethoscope size={16} /></div>
                <div className="info-content">
                  <span className="info-label">Especialidad</span>
                  <span className="info-value">{roleName.replace("_", " ")}</span>
                </div>
              </div>
            )}
            <div className="info-row">
              <div className="info-icon"><Bell size={16} /></div>
              <div className="info-content">
                <span className="info-label">Notificaciones sin leer</span>
                <span className="info-value">{stats?.unread_notifications || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-card">
          <div className="card-title">
            <Save size={18} style={{ color: roleColors.primary }} />
            <h3>Editar Perfil</h3>
          </div>

          <form onSubmit={handleProfileUpdate} className="profile-form">
            <div className="field">
              <label htmlFor="profile-name">
                <User size={14} /> Nombre completo
              </label>
              <input
                id="profile-name"
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="profile-doc">
                <FileText size={14} /> Número de documento
              </label>
              <input
                id="profile-doc"
                type="text"
                value={form.document_number}
                onChange={(e) => setForm((prev) => ({ ...prev, document_number: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="profile-email">
                <Mail size={14} /> Correo electrónico
              </label>
              <input id="profile-email" type="email" value={form.email} disabled className="disabled" />
            </div>

            <button type="submit" className="btn-primary" disabled={saving} style={{ background: roleColors.primary }}>
              <Save size={16} />
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </form>
        </div>

        <div className="profile-card">
          <div className="card-title">
            <Lock size={18} style={{ color: roleColors.primary }} />
            <h3>Seguridad</h3>
          </div>

          <form onSubmit={handlePasswordChange} className="profile-form">
            <div className="field">
              <label htmlFor="new-password">Nueva contraseña</label>
              <input
                id="new-password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                required
                minLength={6}
              />
            </div>

            <div className="field">
              <label htmlFor="confirm-password">Confirmar contraseña</label>
              <input
                id="confirm-password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                required
                minLength={6}
              />
            </div>

            <button type="submit" className="btn-secondary" disabled={savingPassword}>
              <Lock size={16} />
              {savingPassword ? "Actualizando..." : "Actualizar contraseña"}
            </button>
          </form>
        </div>

        <div className="profile-card">
          <div className="card-title">
            <TrendingUp size={18} style={{ color: roleColors.primary }} />
            <h3>Accesos Rápidos</h3>
          </div>

          <div className="quick-actions-grid">
            {isProfessional ? (
              <>
                <button className="quick-action-item" onClick={() => navigate("/professional")}>
                  <div className="qa-icon" style={{ background: "#dbeafe", color: "#2563eb" }}>
                    <Calendar size={20} />
                  </div>
                  <span>Mis Citas</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/calendar")}>
                  <div className="qa-icon" style={{ background: "#d1fae5", color: "#059669" }}>
                    <BarChart3 size={20} />
                  </div>
                  <span>Calendario</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/clinical-history")}>
                  <div className="qa-icon" style={{ background: roleColors.light, color: roleColors.primary }}>
                    <Heart size={20} />
                  </div>
                  <span>Historial</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/professional")}>
                  <div className="qa-icon" style={{ background: "#fef3c7", color: "#d97706" }}>
                    <AlertCircle size={20} />
                  </div>
                  <span>Pendientes</span>
                </button>
              </>
            ) : (
              <>
                <button className="quick-action-item" onClick={() => navigate("/dashboard")}>
                  <div className="qa-icon" style={{ background: "#dbeafe", color: "#2563eb" }}>
                    <Calendar size={20} />
                  </div>
                  <span>Agendar Cita</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/dashboard")}>
                  <div className="qa-icon" style={{ background: "#d1fae5", color: "#059669" }}>
                    <ClipboardList size={20} />
                  </div>
                  <span>Ver Citas</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/dashboard")}>
                  <div className="qa-icon" style={{ background: "#ede9fe", color: "#7c3aed" }}>
                    <Activity size={20} />
                  </div>
                  <span>Actividades</span>
                </button>
                <button className="quick-action-item" onClick={() => navigate("/dashboard")}>
                  <div className="qa-icon" style={{ background: "#fef3c7", color: "#d97706" }}>
                    <Bell size={20} />
                  </div>
                  <span>Notificaciones</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
