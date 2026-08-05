import { useState, useEffect, useCallback } from "react";
import { useAppointments } from "../hooks/useAppointments";
import { AppointmentCard } from "../components/AppointmentCard";
import { AppointmentFilters } from "../components/AppointmentFilters";
import { AppointmentEditForm } from "../components/AppointmentEditForm";
import { History, Calendar, Filter } from "lucide-react";

export default function AppointmentHistory() {
const { fetchHistory, cancelAppointment, editAppointment, deleteAppointment, isLoading, isUpdating } =
  useAppointments();
  const [history, setHistory] = useState([]);
  const [currentFilters, setCurrentFilters] = useState({});
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = useCallback(
    async (filters = {}) => {
      setLoadingHistory(true);
      try {
        const data = await fetchHistory(filters);
        setHistory(data);
      } finally {
        setLoadingHistory(false);
      }
    },
    [fetchHistory],
  );

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleFilter = (filters) => {
    setCurrentFilters(filters);
    loadHistory(filters);
  };

  const handleSearch = (term) => {
    loadHistory({ ...currentFilters, search: term });
  };

  const handleEditSuccess = () => {
    setEditingAppointment(null);
    loadHistory(currentFilters);
  };

  const handleCancel = async (appointmentId) => {
    const result = await cancelAppointment(appointmentId);
    if (result?.success !== false) {
      loadHistory(currentFilters);
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>
            <History size={24} />
            Historial de Citas
          </h1>
          <p>Consulta todas tus citas pasadas, presentes y futuras</p>
        </div>
      </header>

      <AppointmentFilters onFilter={handleFilter} onSearch={handleSearch} />

      <section className="appointments-list">
        {loadingHistory || isLoading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Cargando historial...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <Calendar size={48} />
            <p>No se encontraron citas</p>
            {Object.keys(currentFilters).length > 0 && (
              <button
                onClick={() => handleFilter({})}
                className="btn-link"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="history-count">
              <span>
                {history.length} cita{history.length !== 1 ? "s" : ""} encontrada
                {history.length !== 1 ? "s" : ""}
              </span>
            </div>
            {history.map((apt) => (
              <AppointmentCard
                key={apt.id}
                appointment={apt}
                isAprendiz={true}
                onCancel={() => handleCancel(apt.id)}
                onEdit={() => setEditingAppointment(apt)}
                onDelete={() => deleteAppointment(apt.id)}
                showEditButton={["pending", "confirmed", "rescheduled"].includes(
                  apt.status,
                )}
              />
            ))}
          </>
        )}
      </section>

      {editingAppointment && (
        <div
          className="modal-overlay"
          onClick={() => setEditingAppointment(null)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>
              {["pending", "confirmed"].includes(editingAppointment.status)
                ? "Editar Cita"
                : "Reprogramar Cita"}
            </h2>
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
