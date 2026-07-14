import { useEffect, useState } from "react";
import { usePQRS } from "../hooks/usePQRS";
import { useAuth } from "../../../providers/useAuth";
import { PQRSList } from "../components/PQRSList";
import { PQRSDetail } from "../components/PQRSDetail";
import { PQRSForm } from "../components/PQRSForm";
import {
  FileText,
  Plus,
  Filter,
  BarChart3,
  Clock,
  CheckCircle,
  Eye,
} from "lucide-react";

export default function PQRSPage() {
  const {
    pqrsList,
    selectedPQRS,
    stats,
    loading,
    fetchPQRS,
    fetchPQRSById,
    createPQRS,
    reviewPQRS,
    fetchStats,
    setSelectedPQRS,
  } = usePQRS();
  const { isAprendiz, isProfessional, isAdmin, isCoordination } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState("list");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const canManage = isProfessional() || isAdmin() || isCoordination();

  useEffect(() => {
    fetchPQRS();
    if (canManage) fetchStats();
  }, [fetchPQRS, fetchStats, canManage]);

  const handleFilter = () => {
    const filters = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterCategory) filters.category = filterCategory;
    fetchPQRS(filters);
  };

  const handleCreate = async (data) => {
    const result = await createPQRS(data);
    if (result.success) {
      setShowForm(false);
      fetchPQRS();
    }
  };

  const handleSelect = async (item) => {
    await fetchPQRSById(item.id);
    setActiveTab("detail");
  };

  const handleReview = async (id, status, notes) => {
    await reviewPQRS(id, status, notes);
    fetchPQRS();
    if (canManage) fetchStats();
  };

  const handleBack = () => {
    setSelectedPQRS(null);
    setActiveTab("list");
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>
            <FileText size={24} />
            PQRS
          </h1>
          <p>Peticiones, Quejas, Reclamos, Sugerencias y Felicitaciones</p>
        </div>
        {isAprendiz() && (
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={20} />
            Nueva PQRS
          </button>
        )}
      </header>

      {/* Stats (solo profesionales/admin) */}
      {canManage && stats && (
        <section className="kpi-grid">
          <div className="kpi-card" style={{ borderLeftColor: "#f59e0b" }}>
            <div className="kpi-icon" style={{ color: "#f59e0b" }}>
              <Clock size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.pending}</span>
              <span className="kpi-label">Pendientes</span>
            </div>
          </div>
          <div className="kpi-card" style={{ borderLeftColor: "#3b82f6" }}>
            <div className="kpi-icon" style={{ color: "#3b82f6" }}>
              <Eye size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.in_review}</span>
              <span className="kpi-label">En Revisión</span>
            </div>
          </div>
          <div className="kpi-card" style={{ borderLeftColor: "#22c55e" }}>
            <div className="kpi-icon" style={{ color: "#22c55e" }}>
              <CheckCircle size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.resolved}</span>
              <span className="kpi-label">Resueltas</span>
            </div>
          </div>
          <div className="kpi-card" style={{ borderLeftColor: "#8b5cf6" }}>
            <div className="kpi-icon" style={{ color: "#8b5cf6" }}>
              <BarChart3 size={24} />
            </div>
            <div className="kpi-info">
              <span className="kpi-value">{stats.total}</span>
              <span className="kpi-label">Total</span>
            </div>
          </div>
        </section>
      )}

      {/* Tabs */}
      <nav className="admin-tab-nav">
        <button
          className={`admin-tab ${activeTab === "list" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("list");
            setSelectedPQRS(null);
          }}
        >
          <FileText size={18} />
          Lista
        </button>
      </nav>

      {/* Filters */}
      {activeTab === "list" && (
        <div className="appointment-filters">
          <div className="filters-row">
            <div className="filter-group">
              <Filter size={14} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">Todos los estados</option>
                <option value="pending">Pendiente</option>
                <option value="in_review">En revisión</option>
                <option value="resolved">Resuelta</option>
                <option value="closed">Cerrada</option>
              </select>
            </div>
            <div className="filter-group">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                <option value="peticion">Petición</option>
                <option value="queja">Queja</option>
                <option value="reclamo">Reclamo</option>
                <option value="solicitud">Solicitud</option>
                <option value="felicitacion">Felicitación</option>
              </select>
            </div>
            <button onClick={handleFilter} className="btn-primary btn-sm">
              Filtrar
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {activeTab === "list" && (
        <section>
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <p>Cargando PQRS...</p>
            </div>
          ) : (
            <PQRSList
              pqrsList={pqrsList}
              onSelect={handleSelect}
              showUser={canManage}
            />
          )}
        </section>
      )}

      {activeTab === "detail" && (
        <PQRSDetail
          pqrs={selectedPQRS}
          onBack={handleBack}
          onReview={handleReview}
          isProfessional={canManage}
        />
      )}

      {/* Modal: Create PQRS */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Nueva PQRS</h2>
            <PQRSForm
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
