import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../providers/useAuth";
import { AppointmentCard } from "../components/AppointmentCard";
import { AppointmentRepository } from "../api/appointments.repository";
import { ScheduleBlocksManagement } from "../../../shared/components/ScheduleBlocksManagement";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  Users,
  CheckCircle,
  FileText,
} from "lucide-react";

export default function ProfessionalDashboard() {
  const { profile } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [allAppointments, setAllAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("today");
  const [updatingId, setUpdatingId] = useState(null);

  const depId = profile?.dependency_id;

  useEffect(() => {
    if (depId) {
      fetchDashboardData();
      fetchTodayAppointments();
      fetchAppointments();
    }
  }, [depId, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  // KPIs del dashboard
  const fetchDashboardData = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const [totalRes, pendingRes, completedRes, todayRes] = await Promise.all([
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("dependency_id", depId),
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("dependency_id", depId)
          .eq("status", "pending"),
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("dependency_id", depId)
          .eq("status", "completed"),
        supabase
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("dependency_id", depId)
          .eq("scheduled_date", today),
      ]);

      setDashboardData({
        total_appointments: totalRes.count || 0,
        pending_appointments: pendingRes.count || 0,
        completed_appointments: completedRes.count || 0,
        today_appointments: todayRes.count || 0,
      });
    } catch (err) {
      console.error(err);
      toast.error("Error cargando métricas");
    }
  };

  // Citas de hoy
  const fetchTodayAppointments = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("appointments")
        .select(
          `id, status, scheduled_date, scheduled_time, reason, notes,
          profiles!appointments_user_id_fkey(full_name, document_number),
          dependencies(name, color)`,
        )
        .eq("dependency_id", depId)
        .eq("scheduled_date", today)
        .order("scheduled_time")
        .limit(20);

      setTodayAppointments(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error cargando agenda del día");
    }
  };

  // Todas las citas de la dependencia
  const fetchAppointments = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("appointments")
        .select(
          `*,
          profiles!appointments_user_id_fkey(full_name, document_number),
          dependencies(name, color)`,
        )
        .eq("dependency_id", depId)
        .order("scheduled_date", { ascending: false });

      if (filter !== "all") {
        query = query.eq("status", filter);
      }

      const { data, error } = await query;
      if (error) throw error;
      setAllAppointments(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error cargando citas");
    } finally {
      setLoading(false);
    }
  };

  // Actualizar estado de una cita
  const updateStatus = async (id, status, notes = "") => {
    setUpdatingId(id);
    try {
      const updates = { status };
      if (notes) updates.notes = notes;

      await AppointmentRepository.update(id, updates);

      const labels = {
        confirmed: "Cita confirmada",
        completed: "Cita completada",
        no_show: "Marcada como no asistió",
      };

      toast.success(labels[status] || "Estado actualizado");

      fetchAppointments();
      fetchTodayAppointments();
      fetchDashboardData();
    } catch (err) {
      console.error("Error actualizando cita:", err);
      toast.error(err.message || "No se pudo actualizar la cita");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirm = (id) => {
    updateStatus(id, "confirmed");
  };

  const handleComplete = (id) => {
    updateStatus(id, "completed", "Atención completada");
  };

  const handleNoshow = (id) => {
    if (window.confirm("¿Estás seguro de marcar esta cita como 'No asistió'?")) {
      updateStatus(id, "no_show", "Aprendiz no se presentó a la cita");
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Mi Panel Profesional</h1>
          <p>{profile?.dependencies?.name || "Dependencia"} - Citas asignadas</p>
        </div>
      </header>

      {/* KPI Cards */}
      {dashboardData && (
        <section className="kpi-grid">
          <div className="kpi-card" style={{ borderLeftColor: "#3b82f6" }}>
            <div className="kpi-icon" style={{ color: "#3b82f6" }}>
              <Calendar size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.today_appointments}</span>
              <span className="kpi-label">Citas Hoy</span>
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
              <Users size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{dashboardData.total_appointments}</span>
              <span className="kpi-label">Total Citas</span>
            </div>
          </div>
        </section>
      )}

      {/* TABS */}
      <nav className="admin-tab-nav">
        <button className={`admin-tab ${activeTab === "today" ? "active" : ""}`} onClick={() => setActiveTab("today")}>
          <Calendar size={18} /> Agenda Hoy
        </button>
        <button className={`admin-tab ${activeTab === "all" ? "active" : ""}`} onClick={() => setActiveTab("all")}>
          <FileText size={18} /> Todas las Citas
        </button>
        <button className={`admin-tab ${activeTab === "schedule" ? "active" : ""}`} onClick={() => setActiveTab("schedule")}>
          <Clock size={18} /> Mi Horario
        </button>
      </nav>

      {/* TAB: Today */}
      {activeTab === "today" && (
        <section className="today-schedule">
          <h2><Calendar size={20} /> Agenda de Hoy</h2>
          {todayAppointments.length === 0 ? (
            <div className="empty-state enhanced">
              <Calendar size={48} strokeWidth={1} />
              <h3>No hay citas programadas para hoy</h3>
              <p>Las citas confirmadas para hoy aparecerán aquí</p>
            </div>
          ) : (
            <div className="appointments-timeline">
              {todayAppointments.map((apt) => (
                <div key={apt.id} className="appointment-timeline-item">
                  <div className="timeline-time">{apt.scheduled_time?.slice(0, 5)}</div>
                  <div className="timeline-content">
                    <div className="appointment-info">
                      <h4>{apt.profiles?.full_name || "Sin asignar"}</h4>
                      <p>Doc: {apt.profiles?.document_number || "N/A"}</p>
                      <p className="appointment-reason">{apt.reason}</p>
                    </div>
                    <div className="appointment-actions">
                      {apt.status === "pending" && (
                        <>
                          <button
                            onClick={() => handleConfirm(apt.id)}
                            className="btn-success btn-sm"
                            disabled={updatingId === apt.id}
                          >
                            {updatingId === apt.id ? "..." : "Confirmar"}
                          </button>
                          <button
                            onClick={() => handleNoshow(apt.id)}
                            className="btn-secondary btn-sm"
                            disabled={updatingId === apt.id}
                          >
                            {updatingId === apt.id ? "..." : "No asistió"}
                          </button>
                        </>
                      )}
                      {apt.status === "confirmed" && (
                        <button onClick={() => handleComplete(apt.id)} className="btn-primary btn-sm">Completar</button>
                      )}
                      {apt.status === "completed" && (
                        <span className="status-badge completed"><CheckCircle size={14} /> Completada</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: All Appointments */}
      {activeTab === "all" && (
        <section className="appointments-section">
          <h2><FileText size={20} /> Todas las Citas</h2>
          <div className="filter-tabs">
            {["pending", "confirmed", "completed", "no_show", "all"].map((status) => (
              <button key={status} className={filter === status ? "active" : ""} onClick={() => setFilter(status)}>
                {status === "pending" && "Pendientes"}
                {status === "confirmed" && "Confirmadas"}
                {status === "completed" && "Completadas"}
                {status === "no_show" && "No asistió"}
                {status === "all" && "Todas"}
              </button>
            ))}
          </div>
          <div className="appointments-grid">
            {loading ? (
              <p>Cargando citas...</p>
            ) : allAppointments.length === 0 ? (
              <div className="empty-state enhanced">
                <FileText size={48} strokeWidth={1} />
                <h3>No hay citas con este filtro</h3>
                <p>Intenta cambiar el filtro o revisa más tarde</p>
              </div>
            ) : (
              allAppointments.map((apt) => (
                <div key={apt.id} className="appointment-wrapper">
                  <AppointmentCard appointment={apt} isAprendiz={false} />
                  {apt.status === "pending" && (
                    <div className="professional-actions">
                      <button
                        onClick={() => handleConfirm(apt.id)}
                        className="btn-success btn-sm"
                        disabled={updatingId === apt.id}
                      >
                        {updatingId === apt.id ? "..." : "Confirmar"}
                      </button>
                      <button
                        onClick={() => handleNoshow(apt.id)}
                        className="btn-secondary btn-sm"
                        disabled={updatingId === apt.id}
                      >
                        {updatingId === apt.id ? "..." : "No asistió"}
                      </button>
                    </div>
                  )}
                  {apt.status === "confirmed" && (
                    <div className="professional-actions">
                      <button onClick={() => handleComplete(apt.id)} className="btn-primary btn-sm">Completar atención</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB: Schedule */}
      {activeTab === "schedule" && <ScheduleBlocksManagement />}
    </div>
  );
}
