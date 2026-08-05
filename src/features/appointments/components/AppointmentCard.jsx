import { memo } from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Edit3,
  Repeat,
  Trash2,
} from "lucide-react";

const STATUS_CONFIG = {
  pending: { label: "Pendiente", color: "#f59e0b", icon: AlertCircle },
  confirmed: { label: "Confirmada", color: "#3b82f6", icon: CheckCircle },
  completed: { label: "Completada", color: "#22c55e", icon: CheckCircle },
  cancelled: { label: "Cancelada", color: "#ef4444", icon: XCircle },
  no_show: { label: "No asistió", color: "#6b7280", icon: XCircle },
  rescheduled: { label: "Reprogramada", color: "#8b5cf6", icon: Repeat },
};

function AppointmentCardInner({
  appointment,
  onCancel,
  onEdit,
  onDelete,
  isAprendiz,
  showEditButton = false,
}) {
  const {
    dependencies,
    scheduled_date,
    scheduled_time,
    status,
    reason,
    profiles,
  } = appointment;
  const config = STATUS_CONFIG[status] || {
    label: status,
    color: "#6b7280",
    icon: AlertCircle,
  };
  const Icon = config.icon;

  const canEdit = isAprendiz && showEditButton;
  const canCancel =
    isAprendiz && ["pending", "confirmed"].includes(status);
  const canDelete =
    isAprendiz && ["pending", "confirmed"].includes(status);

  return (
    <div
      className="appointment-card"
      style={{ borderLeft: "4px solid var(--sena-green, #39a900)" }}
    >
      <div className="card-header">
        <div
          className="dependency-badge"
          style={{ background: "var(--sena-green, #39a900)" }}
        >
          {dependencies?.name}
        </div>
        <div className="status-badge" style={{ color: config.color }}>
          <Icon size={16} />
          <span>{config.label}</span>
        </div>
      </div>

      <div className="card-datetime">
        <div className="datetime-item">
          <Calendar size={16} />
          <span>{format(parseISO(scheduled_date), "PPP", { locale: es })}</span>
        </div>
        <div className="datetime-item">
          <Clock size={16} />
          <span>{scheduled_time?.slice(0, 5)}</span>
        </div>
      </div>

      <div className="card-body">
        <p className="reason">{reason}</p>
        {!isAprendiz && profiles && (
          <div className="aprendiz-info">
            <User size={14} />
            <span>{profiles.full_name}</span>
          </div>
        )}
      </div>

      {(canEdit || canCancel || canDelete) && (
        <div className="card-actions">
          {canEdit && (
            <button onClick={onEdit} className="btn-secondary btn-sm">
              <Edit3 size={14} />
              Editar
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => {
                if (window.confirm("¿Estás seguro de cancelar esta cita?")) {
                  onCancel();
                }
              }}
              className="btn-danger btn-sm"
            >
              <XCircle size={14} />
              Cancelar
            </button>
          )}
          {canDelete && onDelete && (
            <button
              onClick={() => {
                if (window.confirm("¿Eliminar esta cita permanentemente? Esta acción no se puede deshacer.")) {
                  onDelete();
                }
              }}
              className="btn-danger btn-sm"
              style={{ background: "#ef4444", borderColor: "#ef4444" }}
            >
              <Trash2 size={14} />
              Eliminar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const AppointmentCard = memo(AppointmentCardInner);
