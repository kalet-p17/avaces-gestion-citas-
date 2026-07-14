import { useState } from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeft,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Eye,
  User,
  Calendar,
  Building,
  MessageSquare,
} from "lucide-react";

const CATEGORY_CONFIG = {
  peticion: { label: "Petición", color: "#8b5cf6" },
  queja: { label: "Queja", color: "#ef4444" },
  reclamo: { label: "Reclamo", color: "#f59e0b" },
  solicitud: { label: "Solicitud", color: "#3b82f6" },
  felicitacion: { label: "Felicitación", color: "#22c55e" },
};

const STATUS_CONFIG = {
  pending: { label: "Pendiente", color: "#f59e0b", icon: Clock },
  in_review: { label: "En revisión", color: "#3b82f6", icon: Eye },
  resolved: { label: "Resuelta", color: "#22c55e", icon: CheckCircle },
  closed: { label: "Cerrada", color: "#6b7280", icon: CheckCircle },
};

const PRIORITY_CONFIG = {
  low: { label: "Baja", color: "#22c55e" },
  medium: { label: "Media", color: "#f59e0b" },
  high: { label: "Alta", color: "#ef4444" },
  critical: { label: "Crítica", color: "#dc2626" },
};

export function PQRSDetail({ pqrs, onBack, onReview, isProfessional }) {
  const [notes, setNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);

  if (!pqrs) return null;

  const catConfig = CATEGORY_CONFIG[pqrs.category] || {
    label: pqrs.category,
    color: "#6b7280",
  };
  const statusConfig = STATUS_CONFIG[pqrs.status] || {
    label: pqrs.status,
    color: "#6b7280",
    icon: Clock,
  };
  const priorityConfig = PRIORITY_CONFIG[pqrs.priority] || {
    label: pqrs.priority,
    color: "#6b7280",
  };
  const StatusIcon = statusConfig.icon;

  const handleReview = async (status) => {
    setReviewing(true);
    await onReview(pqrs.id, status, notes);
    setNotes("");
    setReviewing(false);
  };

  const canReview = isProfessional && ["pending", "in_review"].includes(pqrs.status);

  return (
    <div className="pqrs-detail">
      <div className="pqrs-detail-header">
        <button onClick={onBack} className="btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Volver
        </button>
        <div
          className="pqrs-status-badge"
          style={{ color: statusConfig.color }}
        >
          <StatusIcon size={16} />
          {statusConfig.label}
        </div>
      </div>

      <div className="pqrs-detail-title">
        <h2>{pqrs.subject}</h2>
        <div className="pqrs-detail-meta">
          <span className="pqrs-category-tag" style={{ color: catConfig.color, borderColor: catConfig.color }}>
            {catConfig.label}
          </span>
          <span className="pqrs-priority-tag" style={{ color: priorityConfig.color, borderColor: priorityConfig.color }}>
            Prioridad: {priorityConfig.label}
          </span>
        </div>
      </div>

      <div className="pqrs-detail-info">
        <div className="pqrs-info-item">
          <User size={16} />
          <div>
            <small>Presentado por</small>
            <span>{pqrs.user?.full_name || "Desconocido"}</span>
            {pqrs.user?.document_number && (
              <small>CC: {pqrs.user.document_number}</small>
            )}
          </div>
        </div>
        <div className="pqrs-info-item">
          <Building size={16} />
          <div>
            <small>Dependencia</small>
            <span style={{ color: pqrs.dependency?.color }}>
              {pqrs.dependency?.name || "General"}
            </span>
          </div>
        </div>
        <div className="pqrs-info-item">
          <Calendar size={16} />
          <div>
            <small>Fecha de creación</small>
            <span>
              {format(parseISO(pqrs.created_at), "dd 'de' MMMM 'de' yyyy, HH:mm", {
                locale: es,
              })}
            </span>
          </div>
        </div>
        {pqrs.reviewer && (
          <div className="pqrs-info-item">
            <Eye size={16} />
            <div>
              <small>Revisado por</small>
              <span>{pqrs.reviewer.full_name}</span>
            </div>
          </div>
        )}
      </div>

      <div className="pqrs-detail-body">
        <h3>
          <FileText size={18} />
          Descripción
        </h3>
        <p className="pqrs-full-description">{pqrs.description}</p>
      </div>

      {pqrs.resolution_notes && (
        <div className="pqrs-detail-resolution">
          <h3>
            <MessageSquare size={18} />
            Resolución
          </h3>
          <p>{pqrs.resolution_notes}</p>
        </div>
      )}

      {canReview && (
        <div className="pqrs-review-section">
          <h3>Acciones</h3>
          <div className="field">
            <label>Notas de revisión (opcional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="3"
              placeholder="Agrega observaciones sobre la gestión de esta PQRS..."
            />
          </div>
          <div className="pqrs-review-actions">
            {pqrs.status === "pending" && (
              <button
                onClick={() => handleReview("in_review")}
                className="btn-secondary"
                disabled={reviewing}
              >
                <Eye size={16} />
                Marcar en revisión
              </button>
            )}
            <button
              onClick={() => handleReview("resolved")}
              className="btn-success"
              disabled={reviewing}
            >
              <CheckCircle size={16} />
              Marcar como resuelta
            </button>
            <button
              onClick={() => handleReview("closed")}
              className="btn-danger"
              disabled={reviewing}
            >
              Cerrar PQRS
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
