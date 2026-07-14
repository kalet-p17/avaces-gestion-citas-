import { useState, useEffect } from "react";
import { useActivities } from "../../activities/hooks/useActivities";
import { useAuth } from "../../../providers/useAuth";
import {
  Search,
  Plus,
  Calendar,
  MapPin,
  Users,
  Edit2,
  X,
} from "lucide-react";

const ACTIVITY_TYPES = [
  { value: "taller", label: "Taller" },
  { value: "charla", label: "Charla" },
  { value: "capacitacion", label: "Capacitación" },
  { value: "evento", label: "Evento" },
  { value: "jornada", label: "Jornada" },
];

export function ActivityManagement() {
  const {
    activities,
    pagination,
    loading,
    fetchActivities,
    createActivity,
    updateActivity,
  } = useActivities();
  const { profile } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [filters, setFilters] = useState({ search: "", status: "active" });
  const [form, setForm] = useState({
    title: "",
    description: "",
    activity_type: "taller",
    max_participants: 30,
    start_date: "",
    start_time: "",
    end_date: "",
    end_time: "",
    location: "",
    dependency_id: profile?.dependency_id || 1,
  });

  useEffect(() => {
    fetchActivities(filters);
  }, [filters, fetchActivities]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      start_date: `${form.start_date}T${form.start_time}:00`,
      end_date: `${form.end_date}T${form.end_time}:00`,
      created_by: profile?.id,
    };
    let result;
    if (editingActivity) {
      result = await updateActivity(editingActivity.id, payload);
    } else {
      result = await createActivity(payload);
    }
    if (result.success) {
      setShowForm(false);
      setEditingActivity(null);
      resetForm();
      fetchActivities(filters);
    }
  };

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      activity_type: "taller",
      max_participants: 30,
      start_date: "",
      start_time: "",
      end_date: "",
      end_time: "",
      location: "",
      dependency_id: profile?.dependency_id || 1,
    });
  };

  const handleEdit = (activity) => {
    setEditingActivity(activity);
    setForm({
      title: activity.title,
      description: activity.description || "",
      activity_type: activity.activity_type,
      max_participants: activity.max_participants,
      start_date: activity.start_date?.split("T")[0] || "",
      start_time: activity.start_date?.split("T")[1]?.slice(0, 5) || "",
      end_date: activity.end_date?.split("T")[0] || "",
      end_time: activity.end_date?.split("T")[1]?.slice(0, 5) || "",
      location: activity.location || "",
      dependency_id: activity.dependency_id,
    });
    setShowForm(true);
  };

  return (
    <div className="admin-section">
      <header className="section-header">
        <h2>Gestión de Actividades</h2>
        <button className="btn-primary" onClick={() => { resetForm(); setEditingActivity(null); setShowForm(true); }}>
          <Plus size={18} />
          Nueva Actividad
        </button>
      </header>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar actividad..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">Todos</option>
          <option value="active">Activas</option>
          <option value="completed">Completadas</option>
          <option value="cancelled">Canceladas</option>
        </select>
      </div>

      {/* Activities Grid */}
      {loading ? (
        <p>Cargando actividades...</p>
      ) : activities.length === 0 ? (
        <div className="empty-state">
          <Calendar size={48} />
          <p>No hay actividades registradas</p>
        </div>
      ) : (
        <div className="activities-grid">
          {activities.map((activity) => (
            <div key={activity.id} className="activity-card">
              <div className="activity-header">
                <span className="activity-type-badge">{activity.activity_type}</span>
                <span className={`status-badge ${activity.status}`}>{activity.status}</span>
              </div>
              <h4>{activity.title}</h4>
              {activity.description && <p className="activity-desc">{activity.description}</p>}
              <div className="activity-meta">
                <span><Calendar size={14} /> {new Date(activity.start_date).toLocaleDateString()}</span>
                <span><MapPin size={14} /> {activity.location || "Sin ubicación"}</span>
                <span><Users size={14} /> {activity.current_participants}/{activity.max_participants}</span>
              </div>
              <div className="card-actions">
                <button className="btn-secondary" onClick={() => handleEdit(activity)}>
                  <Edit2 size={14} /> Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="pagination">
          <span>Página {pagination.page} de {pagination.totalPages}</span>
          <div className="page-controls">
            {Array.from({ length: pagination.totalPages }, (_, i) => (
              <button
                key={i + 1}
                className={pagination.page === i + 1 ? "active" : ""}
                onClick={() => fetchActivities({ ...filters, page: i + 1 })}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingActivity ? "Editar Actividad" : "Nueva Actividad"}</h2>
              <button className="btn-secondary" onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="field">
                <label>Título</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Nombre de la actividad"
                  required
                />
              </div>

              <div className="field">
                <label>Descripción</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Descripción de la actividad"
                  rows={3}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Tipo</label>
                  <select
                    value={form.activity_type}
                    onChange={(e) => setForm((f) => ({ ...f, activity_type: e.target.value }))}
                  >
                    {ACTIVITY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Cupos máximo</label>
                  <input
                    type="number"
                    value={form.max_participants}
                    onChange={(e) => setForm((f) => ({ ...f, max_participants: parseInt(e.target.value) }))}
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Fecha inicio</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label>Hora inicio</label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Fecha fin</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label>Hora fin</label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Ubicación</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Ej: Salón 201"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  {editingActivity ? "Guardar cambios" : "Crear actividad"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
