import { useEffect, useState } from "react";
import { useAppointments } from "../hooks/useAppointments";
import { useActivities } from "../../activities/hooks/useActivities";
import { AppointmentForm } from "../components/AppointmentForm";
import { AppointmentEditForm } from "../components/AppointmentEditForm";
import { AppointmentCard } from "../components/AppointmentCard";
import { useAuth } from "../../../providers/useAuth";
import { supabase } from "../../../lib/supabase";
import { toast } from "sonner";
import {
  Plus,
  Calendar,
  ClipboardList,
  Clock,
  CheckCircle,
  Bell,
  AlertCircle,
  TrendingUp,
  History,
} from "lucide-react";

export default function AprendizDashboard() {
  const { appointments, fetchAppointments, cancelAppointment, editAppointment, deleteAppointment, isLoading, isUpdating } =
    useAppointments();
  const { activities, enrollments, fetchActivities, fetchUserEnrollments, enrollInActivity, cancelEnrollment } =
    useActivities();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [requests, setRequests] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [allAppointments, setAllAppointments] = useState([]);

  const fetchDashboardData = async () => {
    try {
      const [totalApts, pendingApts, completedApts, enrolled, pendingReqs, unreadNotifs] = await Promise.all([
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "completed"),
        supabase.from("activity_enrollments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "enrolled"),
        supabase.from("requests").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
      ]);

      setDashboardData({
        total_appointments: totalApts.count || 0,
        pending_appointments: pendingApts.count || 0,
        completed_appointments: completedApts.count || 0,
        enrolled_activities: enrolled.count || 0,
        pending_requests: pendingReqs.count || 0,
        unread_notifications: unreadNotifs.count || 0,
      });
    } catch (err) {
      console.error(err);
      toast.error("Error cargando datos del panel");
    }
  };

  const fetchRequests = async () => {
    try {
      const { data } = await supabase
        .from("requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setRequests(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error cargando solicitudes");
    }
  };

  const fetchAllAppointments = async () => {
    try {
      const { data } = await supabase
        .from("appointments")
        .select("id, status, scheduled_date, scheduled_time, reason, dependencies(name, color), professional:profiles!appointments_professional_id_fkey(full_name)")
        .eq("user_id", user.id)
        .order("scheduled_date", { ascending: false })
        .order("scheduled_time", { ascending: false })
        .limit(50);
      setAllAppointments(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error cargando citas");
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchActivities({ status: "active" });
    fetchUserEnrollments(user.id);
  }, [fetchAppointments, fetchActivities, fetchUserEnrollments, user.id]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
      fetchRequests();
      fetchAllAppointments();
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleEditSuccess = () => {
    setEditingAppointment(null);
    fetchAppointments();
    fetchDashboardData();
    fetchAllAppointments();
  };

  const handleEnroll = async (activityId) => {
    await enrollInActivity(activityId, user.id);
  };

  const isEnrolled = (activityId) => {
    return enrollments.some(
      (e) => e.activity_id === activityId && e.status === "enrolled",
    );
  };

  const nextAppointment = appointments.find(
    (a) => a.status === "pending" || a.status === "confirmed",
  );

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Mi Panel de Bienestar</h1>
          <p>Gestiona tus citas, actividades y solicitudes</p>
        </div>
      </header>

      {/* KPI CARDS */}
      {dashboardData && (
        <section className="kpi-grid">
          <div className="kpi-card" style={{ borderLeftColor: "#3b82f6" }}>
            <div className="kpi-icon" style={{ color: "#3b82f6" }}>
              <Calendar size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.total_appointments}</span>
              <span className="kpi-label">Total Citas</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#f59e0b" }}>
            <div className="kpi-icon" style={{ color: "#f59e0b" }}>
              <Clock size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.pending_appointments}</span>
              <span className="kpi-label">Pendientes</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#22c55e" }}>
            <div className="kpi-icon" style={{ color: "#22c55e" }}>
              <CheckCircle size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.completed_appointments}</span>
              <span className="kpi-label">Completadas</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#8b5cf6" }}>
            <div className="kpi-icon" style={{ color: "#8b5cf6" }}>
              <Bell size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.unread_notifications}</span>
              <span className="kpi-label">Notificaciones</span>
            </div>
          </div>
        </section>
      )}

      {/* PRÓXIMA CITA */}
      {nextAppointment && (
        <div className="next-appointment-banner">
          <div className="banner-icon">
            <Calendar size={24} />
          </div>
          <div className="banner-info">
            <h3>Próxima Cita</h3>
            <p>
              {new Date(nextAppointment.scheduled_date).toLocaleDateString("es-CO", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}{" "}
              a las {nextAppointment.scheduled_time?.slice(0, 5)}
            </p>
            <span className="banner-dep">{nextAppointment.dependencies?.name}</span>
          </div>
          <div className={`banner-status status-${nextAppointment.status}`}>
            {nextAppointment.status === "pending" ? "Pendiente" : "Confirmada"}
          </div>
        </div>
      )}

      {/* TABS */}
      <nav className="admin-tab-nav">
        <button
          className={`admin-tab ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <TrendingUp size={18} />
          Resumen
        </button>
        <button
          className={`admin-tab ${activeTab === "appointments" ? "active" : ""}`}
          onClick={() => setActiveTab("appointments")}
        >
          <Calendar size={18} />
          Mis Citas
        </button>
        <button
          className={`admin-tab ${activeTab === "activities" ? "active" : ""}`}
          onClick={() => setActiveTab("activities")}
        >
          <ClipboardList size={18} />
          Actividades
        </button>
        <button
          className={`admin-tab ${activeTab === "requests" ? "active" : ""}`}
          onClick={() => setActiveTab("requests")}
        >
          <Clock size={18} />
          Solicitudes
        </button>
        <button
          className={`admin-tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          <History size={18} />
          Historial
        </button>
      </nav>

      {/* TAB: Overview */}
      {activeTab === "overview" && (
        <div className="overview-grid">
          <div className="overview-section">
            <h3>Citas Recientes</h3>
            {appointments.slice(0, 5).map((apt) => (
              <AppointmentCard
                key={apt.id}
                appointment={apt}
                isAprendiz={true}
                onCancel={() => cancelAppointment(apt.id)}
                onEdit={() => setEditingAppointment(apt)}
                onDelete={() => deleteAppointment(apt.id)}
                showEditButton={["pending", "confirmed", "rescheduled"].includes(apt.status)}
              />
            ))}
            {appointments.length === 0 && (
              <div className="empty-state enhanced">
                <Calendar size={48} strokeWidth={1} />
                <h3>No tienes citas registradas</h3>
                <p>Agenda tu primera cita de bienestar para comenzar tu seguimiento</p>
                <button onClick={() => setShowForm(true)} className="btn-primary">
                  <Plus size={18} />
                  Agendar Primera Cita
                </button>
              </div>
            )}
          </div>

          <div className="overview-section">
            <h3>Actividades Disponibles</h3>
            {activities.slice(0, 3).map((activity) => (
              <div key={activity.id} className="overview-activity">
                <span className="activity-type-badge">{activity.activity_type}</span>
                <span className="activity-title">{activity.title}</span>
                <span className="activity-date">
                  {new Date(activity.start_date).toLocaleDateString()}
                </span>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="empty-text">No hay actividades disponibles</p>
            )}
          </div>
        </div>
      )}

      {/* TAB: Appointments */}
      {activeTab === "appointments" && (
        <>
          <div style={{ marginBottom: "1rem" }}>
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <Plus size={20} />
              Nueva Cita
            </button>
          </div>

          {showForm && (
            <div className="modal-overlay" onClick={() => setShowForm(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Solicitar Nueva Cita</h2>
                <AppointmentForm
                  onSuccess={() => {
                    setShowForm(false);
                    fetchAppointments();
                    fetchDashboardData();
                  }}
                />
              </div>
            </div>
          )}

          <section className="appointments-list">
            {isLoading ? (
              <p>Cargando tus citas...</p>
            ) : appointments.length === 0 ? (
              <div className="empty-state">
                <p>No tienes citas agendadas</p>
                <button onClick={() => setShowForm(true)} className="btn-link">
                  Agenda tu primera cita aquí
                </button>
              </div>
            ) : (
              appointments.map((apt) => (
                <AppointmentCard
                  key={apt.id}
                  appointment={apt}
                  isAprendiz={true}
                  onCancel={() => cancelAppointment(apt.id)}
                  onEdit={() => setEditingAppointment(apt)}
                  onDelete={() => deleteAppointment(apt.id)}
                  showEditButton={["pending", "confirmed", "rescheduled"].includes(apt.status)}
                />
              ))
            )}
          </section>
        </>
      )}

      {/* TAB: Activities */}
      {activeTab === "activities" && (
        <section>
          {activities.length === 0 ? (
            <div className="empty-state enhanced">
              <ClipboardList size={48} strokeWidth={1} />
              <h3>No hay actividades disponibles</h3>
              <p>Pronto se publicarán nuevas actividades de bienestar. ¡Mantente atento!</p>
            </div>
          ) : (
            <div className="activities-grid">
              {activities.map((activity) => (
                <div key={activity.id} className="activity-card">
                  <div className="activity-header">
                    <span className="activity-type-badge">{activity.activity_type}</span>
                    <span className="activity-dependency" style={{ color: "var(--sena-green, #39a900)" }}>
                      {activity.dependencies?.name}
                    </span>
                  </div>
                  <h4>{activity.title}</h4>
                  {activity.description && <p className="activity-desc">{activity.description}</p>}
                  <div className="activity-meta">
                    <span><Calendar size={14} /> {new Date(activity.start_date).toLocaleDateString()}</span>
                    <span><Clock size={14} /> {new Date(activity.start_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <div className="card-actions">
                    {isEnrolled(activity.id) ? (
                      <button
                        className="btn-secondary"
                        onClick={() => cancelEnrollment(activity.id, user.id)}
                        style={{ color: "#ef4444" }}
                      >
                        Cancelar inscripción
                      </button>
                    ) : activity.current_participants >= activity.max_participants ? (
                      <span className="status-badge full">Cupos llenos</span>
                    ) : (
                      <button
                        className="btn-primary"
                        onClick={() => handleEnroll(activity.id)}
                      >
                        Inscribirme
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: Requests */}
      {activeTab === "requests" && (
        <section>
          {requests.length === 0 ? (
            <div className="empty-state enhanced">
              <Clock size={48} strokeWidth={1} />
              <h3>No tienes solicitudes registradas</h3>
              <p>Cuando realices solicitudes, aparecerán aquí para darles seguimiento</p>
            </div>
          ) : (
            <div className="requests-list">
              {requests.map((req) => (
                <div key={req.id} className="request-card">
                  <div className="request-header">
                    <h4>{req.title}</h4>
                    <span className={`status-badge ${req.status}`}>
                      {req.status === "pending" && <Clock size={14} />}
                      {req.status === "approved" && <CheckCircle size={14} />}
                      {req.status === "rejected" && <AlertCircle size={14} />}
                      {req.status === "pending"
                        ? "Pendiente"
                        : req.status === "approved"
                          ? "Aprobada"
                          : "Rechazada"}
                    </span>
                  </div>
                  {req.description && <p>{req.description}</p>}
                  <small>{new Date(req.created_at).toLocaleDateString()}</small>
                  {req.review_notes && (
                    <div className="review-notes">
                      <strong>Nota:</strong> {req.review_notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: History */}
      {activeTab === "history" && (
        <section className="appointments-list">
          <div className="history-header">
            <p>Todas tus citas ({allAppointments.length})</p>
          </div>
          {allAppointments.length === 0 ? (
            <div className="empty-state enhanced">
              <History size={48} strokeWidth={1} />
              <h3>No tienes citas en tu historial</h3>
              <p>Todas tus citas aparecerán aquí una vez que las agendes</p>
            </div>
          ) : (
            allAppointments.map((apt) => (
              <AppointmentCard
                key={apt.id}
                appointment={apt}
                isAprendiz={true}
                onCancel={() => cancelAppointment(apt.id)}
                onEdit={() => setEditingAppointment(apt)}
                onDelete={() => deleteAppointment(apt.id)}
                showEditButton={["pending", "confirmed", "rescheduled"].includes(apt.status)}
              />
            ))
          )}
        </section>
      )}

      {/* MODAL: Edit Appointment */}
      {editingAppointment && (
        <div className="modal-overlay" onClick={() => setEditingAppointment(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Editar Cita</h2>
            <AppointmentEditForm
              appointment={editingAppointment}
              onSuccess={handleEditSuccess}
              onCancel={() => setEditingAppointment(null)}
              editAppointment={editAppointment}
              isUpdating={isUpdating}
            />
          </div>
        </div>
      )}
    </div>
  );
}
