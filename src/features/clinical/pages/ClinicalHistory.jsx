import { useState, useEffect } from "react";
import { useClinical } from "../hooks/useClinical";
import { useAuth } from "../../../providers/useAuth";
import {
  Search,
  Plus,
  FileText,
  AlertTriangle,
  Calendar,
  User,
  Shield,
  X,
} from "lucide-react";
import { CONSULTATION_TYPES, RISK_LEVELS } from "../../../shared/utils/constants";

export default function ClinicalHistory() {
  const { profile, hasPermission } = useAuth();
  const {
    records,
    apprentices,
    loading,
    fetchRecords,
    fetchApprentices,
    createRecord,
  } = useClinical();
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedApprentice, setSelectedApprentice] = useState(null);
  const [form, setForm] = useState({
    apprentice_id: "",
    consultation_type: profile?.roles?.name?.toLowerCase() || "general",
    chief_complaint: "",
    observations: "",
    treatment_plan: "",
    follow_up_notes: "",
    risk_level: "low",
    next_appointment_date: "",
    is_confidential: false,
  });

  useEffect(() => {
    fetchApprentices();
    fetchRecords();
  }, [fetchApprentices, fetchRecords]);

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    const result = await createRecord(form);
    if (result.success) {
      setShowForm(false);
      setForm({
        apprentice_id: "",
        consultation_type: profile?.roles?.name?.toLowerCase() || "general",
        chief_complaint: "",
        observations: "",
        treatment_plan: "",
        follow_up_notes: "",
        risk_level: "low",
        next_appointment_date: "",
        is_confidential: false,
      });
      fetchRecords(selectedApprentice);
    }
  };

  const handleSelectApprentice = (apprenticeId) => {
    setSelectedApprentice(apprenticeId);
    fetchRecords(apprenticeId);
  };

  const filteredApprentices = apprentices.filter(
    (a) =>
      a.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.document_number?.includes(searchTerm),
  );

  const getRiskColor = (level) =>
    RISK_LEVELS.find((r) => r.value === level)?.color || "#6b7280";

  const getTypeColor = (type) =>
    CONSULTATION_TYPES.find((t) => t.value === type)?.color || "#6b7280";

  return (
    <div className="clinical-page">
      <header className="dashboard-header">
        <div>
          <h1>Historial Clínico</h1>
          <p>Registro de atenciones y seguimientos</p>
        </div>
        {hasPermission("clinical.create") && (
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={18} />
            Nuevo Registro
          </button>
        )}
      </header>

      <div className="clinical-layout">
        <aside className="clinical-sidebar">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar aprendiz..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="apprentice-list">
            {filteredApprentices.map((apt) => (
              <div
                key={apt.id}
                className={`apprentice-item ${selectedApprentice === apt.id ? "selected" : ""}`}
                onClick={() => handleSelectApprentice(apt.id)}
              >
                <div className="apprentice-avatar-sm">
                  {apt.full_name?.[0]}
                </div>
                <div className="apprentice-item-info">
                  <span className="item-name">{apt.full_name}</span>
                  <span className="item-doc">Doc: {apt.document_number}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="clinical-content">
          {loading ? (
            <p className="loading-text">Cargando registros...</p>
          ) : records.length === 0 ? (
            <div className="empty-state">
              <FileText size={48} />
              <p>
                {selectedApprentice
                  ? "Sin registros para este aprendiz"
                  : "Selecciona un aprendiz para ver su historial"}
              </p>
            </div>
          ) : (
            <div className="records-timeline">
              {records.map((record) => (
                <div key={record.id} className="record-card">
                  <div className="record-header">
                    <div className="record-type-badge" style={{ color: getTypeColor(record.consultation_type) }}>
                      {CONSULTATION_TYPES.find((t) => t.value === record.consultation_type)?.label}
                    </div>
                    <div className="record-risk" style={{ color: getRiskColor(record.risk_level) }}>
                      <AlertTriangle size={14} />
                      Riesgo: {RISK_LEVELS.find((r) => r.value === record.risk_level)?.label}
                    </div>
                    <span className="record-date">
                      {new Date(record.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="record-apprentice">
                    <User size={14} />
                    {record.apprentice?.full_name} - Doc: {record.apprentice?.document_number}
                  </div>

                  {record.chief_complaint && (
                    <div className="record-section">
                      <strong>Motivo de consulta:</strong>
                      <p>{record.chief_complaint}</p>
                    </div>
                  )}

                  <div className="record-section">
                    <strong>Observaciones:</strong>
                    <p>{record.observations}</p>
                  </div>

                  {record.treatment_plan && (
                    <div className="record-section">
                      <strong>Plan de tratamiento:</strong>
                      <p>{record.treatment_plan}</p>
                    </div>
                  )}

                  {record.follow_up_notes && (
                    <div className="record-section">
                      <strong>Notas de seguimiento:</strong>
                      <p>{record.follow_up_notes}</p>
                    </div>
                  )}

                  <div className="record-footer">
                    <span className="record-professional">
                      <Shield size={14} /> {record.professional?.full_name}
                    </span>
                    {record.next_appointment_date && (
                      <span className="record-next">
                        <Calendar size={14} /> Próxima: {record.next_appointment_date}
                      </span>
                    )}
                    {record.is_confidential && (
                      <span className="record-confidential">
                        <Shield size={14} /> Confidencial
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Nuevo Registro Clínico</h2>
              <button className="btn-secondary" onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="modal-form">
              <div className="field">
                <label>Aprendiz</label>
                <select
                  value={form.apprentice_id}
                  onChange={(e) => setForm((f) => ({ ...f, apprentice_id: e.target.value }))}
                  required
                >
                  <option value="">Seleccionar aprendiz</option>
                  {apprentices.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.full_name} - {a.document_number}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Tipo de consulta</label>
                  <select
                    value={form.consultation_type}
                    onChange={(e) => setForm((f) => ({ ...f, consultation_type: e.target.value }))}
                  >
                    {CONSULTATION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Nivel de riesgo</label>
                  <select
                    value={form.risk_level}
                    onChange={(e) => setForm((f) => ({ ...f, risk_level: e.target.value }))}
                  >
                    {RISK_LEVELS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Motivo de consulta</label>
                <input
                  type="text"
                  value={form.chief_complaint}
                  onChange={(e) => setForm((f) => ({ ...f, chief_complaint: e.target.value }))}
                  placeholder="Motivo principal de la atención"
                />
              </div>

              <div className="field">
                <label>Observaciones *</label>
                <textarea
                  value={form.observations}
                  onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))}
                  placeholder="Describa las observaciones de la atención..."
                  rows={4}
                  required
                />
              </div>

              <div className="field">
                <label>Plan de tratamiento</label>
                <textarea
                  value={form.treatment_plan}
                  onChange={(e) => setForm((f) => ({ ...f, treatment_plan: e.target.value }))}
                  placeholder="Acciones a seguir, recomendaciones..."
                  rows={3}
                />
              </div>

              <div className="field">
                <label>Notas de seguimiento</label>
                <textarea
                  value={form.follow_up_notes}
                  onChange={(e) => setForm((f) => ({ ...f, follow_up_notes: e.target.value }))}
                  placeholder="Seguimiento, evolución, observaciones..."
                  rows={3}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label>Próxima cita</label>
                  <input
                    type="date"
                    value={form.next_appointment_date}
                    onChange={(e) => setForm((f) => ({ ...f, next_appointment_date: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.is_confidential}
                      onChange={(e) => setForm((f) => ({ ...f, is_confidential: e.target.checked }))}
                    />
                    Registro confidencial
                  </label>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  <FileText size={18} />
                  Guardar registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
