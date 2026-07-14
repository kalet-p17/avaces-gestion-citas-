import { useState, useEffect } from "react";
import { useActivities } from "../hooks/useActivities";
import { useAuth } from "../../../providers/useAuth";
import {
  Search,
  Calendar,
  MapPin,
  Users,
  CheckCircle,
  XCircle,
} from "lucide-react";

export default function ActivitiesPage() {
  const { user, isAprendiz } = useAuth();
  const {
    activities,
    enrollments,
    pagination,
    loading,
    fetchActivities,
    enrollInActivity,
    fetchUserEnrollments,
    cancelEnrollment,
  } = useActivities();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");

  useEffect(() => {
    fetchActivities({ status: statusFilter, search: searchTerm });
    if (isAprendiz()) {
      fetchUserEnrollments(user.id);
    }
  }, [statusFilter, searchTerm, fetchActivities, fetchUserEnrollments, user, isAprendiz]);

  const isEnrolled = (activityId) =>
    enrollments.some((e) => e.activity_id === activityId && e.status !== "cancelled");

  const handleEnroll = async (activityId) => {
    await enrollInActivity(activityId, user.id);
    fetchActivities({ status: statusFilter, search: searchTerm });
  };

  const handleCancelEnrollment = async (activityId) => {
    await cancelEnrollment(activityId, user.id);
    fetchActivities({ status: statusFilter, search: searchTerm });
  };

  return (
    <div className="activities-page">
      <header className="dashboard-header">
        <div>
          <h1>Actividades</h1>
          <p>Encuentra talleres, charlas y eventos disponibles</p>
        </div>
      </header>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar actividad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Todos</option>
          <option value="active">Activas</option>
          <option value="completed">Completadas</option>
          <option value="cancelled">Canceladas</option>
        </select>
      </div>

      {loading ? (
        <p>Cargando actividades...</p>
      ) : activities.length === 0 ? (
        <div className="empty-state">
          <Calendar size={48} />
          <p>No hay actividades registradas</p>
        </div>
      ) : (
        <div className="enrollment-grid">
          {activities.map((activity) => (
            <div key={activity.id} className="enrollment-card">
              <div className="activity-header">
                <span className="activity-type-badge">{activity.activity_type}</span>
                <span className={`status-badge ${activity.status}`}>{activity.status}</span>
              </div>
              <h4>{activity.title}</h4>
              {activity.description && <p className="activity-desc">{activity.description}</p>}
              <div className="enrollment-meta">
                <span><Calendar size={14} /> {new Date(activity.start_date).toLocaleDateString()}</span>
                <span><MapPin size={14} /> {activity.location || "Sin ubicación"}</span>
                <span><Users size={14} /> {activity.current_participants}/{activity.max_participants}</span>
              </div>
              {isAprendiz() && activity.status === "active" && (
                <div className="card-actions">
                  {isEnrolled(activity.id) ? (
                    <button
                      className="btn-secondary"
                      onClick={() => handleCancelEnrollment(activity.id)}
                    >
                      <XCircle size={14} /> Cancelar inscripción
                    </button>
                  ) : (
                    <button
                      className="btn-primary"
                      onClick={() => handleEnroll(activity.id)}
                      disabled={activity.current_participants >= activity.max_participants}
                    >
                      <CheckCircle size={14} /> Inscribirme
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination">
          <span>Página {pagination.page} de {pagination.totalPages}</span>
          <div className="pagination-controls">
            {Array.from({ length: pagination.totalPages }, (_, i) => (
              <button
                key={i + 1}
                className={`pagination-btn ${pagination.page === i + 1 ? "active" : ""}`}
                onClick={() => fetchActivities({ status: statusFilter, search: searchTerm, page: i + 1 })}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
