import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Eye,
} from "lucide-react";

const CATEGORY_CONFIG = {
  peticion: { label: "Petición", color: "#8b5cf6", icon: FileText },
  queja: { label: "Queja", color: "#ef4444", icon: AlertCircle },
  reclamo: { label: "Reclamo", color: "#f59e0b", icon: AlertCircle },
  solicitud: { label: "Solicitud", color: "#3b82f6", icon: FileText },
  felicitacion: { label: "Felicitación", color: "#22c55e", icon: CheckCircle },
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

export function PQRSList({ pqrsList, onSelect, showUser = true }) {
  if (pqrsList.length === 0) {
    return (
      <div className="pqrs-empty">
        <FileText size={48} />
        <p>No hay PQRS registradas</p>
      </div>
    );
  }

  return (
    <div className="pqrs-list">
      {pqrsList.map((item) => {
        const catConfig = CATEGORY_CONFIG[item.category] || {
          label: item.category,
          color: "#6b7280",
          icon: FileText,
        };
        const statusConfig = STATUS_CONFIG[item.status] || {
          label: item.status,
          color: "#6b7280",
          icon: Clock,
        };
        const priorityConfig = PRIORITY_CONFIG[item.priority] || {
          label: item.priority,
          color: "#6b7280",
        };
        const CatIcon = catConfig.icon;
        const StatusIcon = statusConfig.icon;

        return (
          <button
            key={item.id}
            className="pqrs-card"
            onClick={() => onSelect(item)}
          >
            <div className="pqrs-card-header">
              <div className="pqrs-category" style={{ color: catConfig.color }}>
                <CatIcon size={16} />
                <span>{catConfig.label}</span>
              </div>
              <div className="pqrs-priority">
                <span
                  className="priority-dot"
                  style={{ background: priorityConfig.color }}
                />
                {priorityConfig.label}
              </div>
            </div>

            <h4 className="pqrs-subject">{item.subject}</h4>

            <p className="pqrs-description">
              {item.description?.slice(0, 120)}
              {item.description?.length > 120 ? "..." : ""}
            </p>

            <div className="pqrs-card-footer">
              <div className="pqrs-status" style={{ color: statusConfig.color }}>
                <StatusIcon size={14} />
                {statusConfig.label}
              </div>
              <span className="pqrs-date">
                {format(parseISO(item.created_at), "dd MMM yyyy", { locale: es })}
              </span>
              {showUser && item.user && (
                <span className="pqrs-user">{item.user.full_name}</span>
              )}
              {item.dependency && (
                <span
                  className="pqrs-dep"
                  style={{ color: item.dependency.color }}
                >
                  {item.dependency.name}
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
