import { useState, useEffect } from "react";
import { useInstructor } from "../hooks/useInstructor";
import {
  Search,
  UserPlus,
  FileText,
  AlertTriangle,
  Users,
  ClipboardList,
  TrendingUp,
} from "lucide-react";

const NOVELTY_TYPES = [
  { value: "academica", label: "Académica" },
  { value: "disciplinaria", label: "Disciplinaria" },
  { value: "salud", label: "Salud" },
  { value: "general", label: "General" },
  { value: "riesgo", label: "Riesgo" },
];

const SEVERITY_LEVELS = [
  { value: "low", label: "Baja", color: "#22c55e" },
  { value: "medium", label: "Media", color: "#f59e0b" },
  { value: "high", label: "Alta", color: "#ef4444" },
  { value: "critical", label: "Crítica", color: "#dc2626" },
];

export default function InstructorDashboard() {
  const {
    apprentices,
    selectedApprentice,
    novelties,
    stats,
    loading,
    searchApprentices,
    loadApprenticeDetail,
    clearSelectedApprentice,
    createNovelty,
    fetchStats,
    fetchNovelties,
  } = useInstructor();

  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("search");
  const [showNoveltyForm, setShowNoveltyForm] = useState(false);
  const [noveltyForm, setNoveltyForm] = useState({
    apprenticeId: "",
    type: "general",
    title: "",
    description: "",
    severity: "low",
  });

  useEffect(() => {
    fetchStats();
    fetchNovelties();
  }, [fetchStats, fetchNovelties]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchApprentices(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, searchApprentices]);

  const handleCreateNovelty = async (e) => {
    e.preventDefault();
    const result = await createNovelty(noveltyForm);
    if (result.success) {
      setShowNoveltyForm(false);
      setNoveltyForm({
        apprenticeId: "",
        type: "general",
        title: "",
        description: "",
        severity: "low",
      });
    }
  };

  return (
    <div className="instructor-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Panel del Instructor</h1>
          <p>Gestión de aprendices y novedades</p>
        </div>
      </header>

      {/* STATS CARDS */}
      {stats && (
        <section className="kpi-grid">
          <div className="kpi-card" style={{ borderLeftColor: "#3b82f6" }}>
            <div className="kpi-icon" style={{ color: "#3b82f6" }}>
              <Users size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.total_apprentices || 0}</span>
              <span className="kpi-label">Aprendices atendidos</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#f59e0b" }}>
            <div className="kpi-icon" style={{ color: "#f59e0b" }}>
              <ClipboardList size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.total_novelties || 0}</span>
              <span className="kpi-label">Novedades registradas</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#22c55e" }}>
            <div className="kpi-icon" style={{ color: "#22c55e" }}>
              <TrendingUp size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.recent_novelties || 0}</span>
              <span className="kpi-label">Últimos 30 días</span>
            </div>
          </div>

          <div className="kpi-card" style={{ borderLeftColor: "#ef4444" }}>
            <div className="kpi-icon" style={{ color: "#ef4444" }}>
              <AlertTriangle size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.critical_novelties || 0}</span>
              <span className="kpi-label">Casos críticos</span>
            </div>
          </div>
        </section>
      )}

      {/* TABS */}
      <nav className="admin-tab-nav">
        <button
          className={`admin-tab ${activeTab === "search" ? "active" : ""}`}
          onClick={() => setActiveTab("search")}
        >
          <Search size={18} />
          Buscar Aprendices
        </button>
        <button
          className={`admin-tab ${activeTab === "novelties" ? "active" : ""}`}
          onClick={() => setActiveTab("novelties")}
        >
          <FileText size={18} />
          Mis Novedades
        </button>
      </nav>

      <div className="admin-tab-content">
        {/* TAB: Buscar Aprendices */}
        {activeTab === "search" && (
          <div className="instructor-section">
            <div className="filters-bar">
              <div className="search-box">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Buscar por nombre, documento o email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button
                className="btn-primary"
                onClick={() => setShowNoveltyForm(true)}
              >
                <FileText size={18} />
                Nueva Novedad
              </button>
            </div>

            {/* Lista de aprendices */}
            <div className="apprentices-grid">
              {loading && apprentices.length === 0 ? (
                <p className="loading-text">Buscando aprendices...</p>
              ) : apprentices.length === 0 ? (
                <div className="empty-state">
                  <Users size={48} />
                  <p>No se encontraron aprendices</p>
                </div>
              ) : (
                apprentices.map((apt) => (
                  <div
                    key={apt.id}
                    className="apprentice-card"
                    onClick={() => loadApprenticeDetail(apt.id)}
                  >
                    <div className="apprentice-avatar">
                      {apt.full_name?.[0]}
                    </div>
                    <div className="apprentice-info">
                      <h4>{apt.full_name}</h4>
                      <p>Doc: {apt.document_number}</p>
                      <p>{apt.dependency_name}</p>
                    </div>
                    <div className="apprentice-stats">
                      <span className="stat-badge">
                        {apt.total_appointments} citas
                      </span>
                      {apt.pending_appointments > 0 && (
                        <span className="stat-badge warning">
                          {apt.pending_appointments} pendientes
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Detalle del aprendiz seleccionado */}
            {selectedApprentice && (
              <div className="apprentice-detail-modal">
                <div className="modal-overlay" onClick={() => clearSelectedApprentice()}>
                  <div
                    className="modal-content"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="modal-header">
                      <h2>{selectedApprentice.profile?.full_name}</h2>
                      <button
                        className="btn-secondary"
                        onClick={() => clearSelectedApprentice()}
                      >
                        Cerrar
                      </button>
                    </div>

                    <div className="apprentice-detail-info">
                      <p>
                        <strong>Documento:</strong>{" "}
                        {selectedApprentice.profile?.document_number}
                      </p>
                      <p>
                        <strong>Dependencia:</strong>{" "}
                        {selectedApprentice.profile?.dependencies?.name}
                      </p>
                      <p>
                        <strong>Email:</strong>{" "}
                        {selectedApprentice.profile?.email}
                      </p>
                    </div>

                    <h3>Citas recientes</h3>
                    <div className="detail-list">
                      {selectedApprentice.appointments.length === 0 ? (
                        <p className="empty-text">Sin citas registradas</p>
                      ) : (
                        selectedApprentice.appointments.map((apt) => (
                          <div key={apt.id} className="detail-item">
                            <span>{apt.scheduled_date}</span>
                            <span>{apt.scheduled_time}</span>
                            <span className={`status-badge ${apt.status}`}>
                              {apt.status}
                            </span>
                            <span>{apt.dependencies?.name}</span>
                          </div>
                        ))
                      )}
                    </div>

                    <h3>Novedades</h3>
                    <div className="detail-list">
                      {selectedApprentice.novelties.length === 0 ? (
                        <p className="empty-text">Sin novedades registradas</p>
                      ) : (
                        selectedApprentice.novelties.map((n) => (
                          <div key={n.id} className="detail-item novelty-item">
                            <span className={`severity-badge ${n.severity}`}>
                              {n.severity}
                            </span>
                            <div>
                              <strong>{n.title}</strong>
                              <p>{n.description}</p>
                              <small>
                                {new Date(n.created_at).toLocaleDateString()}
                              </small>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      className="btn-primary"
                      onClick={() => {
                        setNoveltyForm((prev) => ({
                          ...prev,
                          apprenticeId: selectedApprentice.profile?.id,
                        }));
                        setShowNoveltyForm(true);
                        clearSelectedApprentice();
                      }}
                    >
                      <FileText size={18} />
                      Registrar novedad
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: Novedades */}
        {activeTab === "novelties" && (
          <div className="novelties-section">
            {novelties.length === 0 ? (
              <div className="empty-state">
                <FileText size={48} />
                <p>No has registrado novedades</p>
              </div>
            ) : (
              <div className="novelties-list">
                {novelties.map((n) => (
                  <div key={n.id} className="novelty-card">
                    <div className="novelty-header">
                      <span className={`severity-badge ${n.severity}`}>
                        {SEVERITY_LEVELS.find((s) => s.value === n.severity)
                          ?.label || n.severity}
                      </span>
                      <span className="novelty-type">{n.novelty_type}</span>
                      <span className="novelty-date">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h4>{n.title}</h4>
                    <p>{n.description}</p>
                    <small className="novelty-apprentice">
                      Aprendiz: {n.profiles?.full_name || "Desconocido"}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: Nueva Novedad */}
      {showNoveltyForm && (
        <div
          className="modal-overlay"
          onClick={() => setShowNoveltyForm(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Registrar Novedad</h2>
              <button
                className="btn-secondary"
                onClick={() => setShowNoveltyForm(false)}
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleCreateNovelty} className="profile-form">
              <div className="field">
                <label>Aprendiz</label>
                <input
                  type="text"
                  value={
                    apprentices.find((a) => a.id === noveltyForm.apprenticeId)
                      ?.full_name || ""
                  }
                  disabled
                  className="disabled"
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Tipo de novedad</label>
                  <select
                    value={noveltyForm.type}
                    onChange={(e) =>
                      setNoveltyForm((prev) => ({
                        ...prev,
                        type: e.target.value,
                      }))
                    }
                  >
                    {NOVELTY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Severidad</label>
                  <select
                    value={noveltyForm.severity}
                    onChange={(e) =>
                      setNoveltyForm((prev) => ({
                        ...prev,
                        severity: e.target.value,
                      }))
                    }
                  >
                    {SEVERITY_LEVELS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Título</label>
                <input
                  type="text"
                  value={noveltyForm.title}
                  onChange={(e) =>
                    setNoveltyForm((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  placeholder="Resumen de la novedad"
                  required
                />
              </div>

              <div className="field">
                <label>Descripción</label>
                <textarea
                  value={noveltyForm.description}
                  onChange={(e) =>
                    setNoveltyForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Describe los detalles de la novedad..."
                  rows={4}
                  required
                />
              </div>

              <button type="submit" className="btn-primary">
                <FileText size={18} />
                Registrar novedad
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
