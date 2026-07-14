import { useEffect, useState } from "react";
import { useAdmin } from "../hooks/useAdmin";
import { Clock, User, Search, ChevronLeft, ChevronRight } from "lucide-react";

const ACTION_COLORS = {
  CREATE_USER: "#22C55e",
  UPDATE_USER: "#3B82F6",
  DELETE_APPOINTMENT: "#ef4444",
  UPDATE_CONFIG: "#f59e0b",
};

const PAGE_SIZE = 20;

export function AuditLogViewer() {
  const { auditLogs, fetchAuditLogs, loading } = useAdmin();
  const [filter, setFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const filters = {};
    if (dateFrom) filters.from = dateFrom;
    if (dateTo) filters.to = dateTo;
    fetchAuditLogs(filters);
  }, [fetchAuditLogs, dateFrom, dateTo]);

  const filteredLogs = filter
    ? auditLogs.filter(
        (l) =>
          (l.action && l.action.includes(filter)) ||
          (l.entity_type && l.entity_type.includes(filter)),
      )
    : auditLogs;

  const totalPages = Math.ceil(filteredLogs.length / PAGE_SIZE);
  const paginatedLogs = filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setPage(1);
  }, [filter, dateFrom, dateTo]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <div className="admin-section">
      <h2>Registro de auditoría</h2>

      <div className="audit-filters" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <div className="search-box" style={{ flex: "1", minWidth: 200 }}>
          <Search size={18} />
          <input
            type="text"
            placeholder="Filtrar por acción..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <label style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Desde:</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{ padding: "0.5rem", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", fontSize: "0.875rem" }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <label style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Hasta:</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{ padding: "0.5rem", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", fontSize: "0.875rem" }}
          />
        </div>
      </div>

      {loading ? (
        <p>Cargando registros...</p>
      ) : paginatedLogs.length === 0 ? (
        <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "2rem" }}>
          No hay registros de auditoría
        </p>
      ) : (
        <>
          <div className="audit-timeline">
            {paginatedLogs.map((log) => (
              <div key={log.id} className="audit-item">
                <div
                  className="audit-dot"
                  style={{ background: ACTION_COLORS[log.action] || "#666" }}
                />
                <div className="audit-content">
                  <div className="audit-header">
                    <span
                      className="audit-action"
                      style={{ color: ACTION_COLORS[log.action] }}
                    >
                      {log.action}
                    </span>
                    <span className="audit-time">
                      <Clock size={14} />
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="audit-details">
                    <p>
                      <User size={14} />
                      <span>{log.entity_type}</span>
                      {log.entity_id && ` (ID: ${log.entity_id})`}
                    </p>

                    {log.old_data && (
                      <div className="audit-changes">
                        <div className="change-box old">
                          <span className="label">Antes</span>
                          <pre>{JSON.stringify(log.old_data, null, 2)}</pre>
                        </div>
                        {log.new_data && (
                          <div className="change-box new">
                            <span className="label">Después</span>
                            <pre>{JSON.stringify(log.new_data, null, 2)}</pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem", marginTop: "1.5rem" }}>
              <button
                className="btn-secondary"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: "0.4rem" }}
              >
                <ChevronLeft size={18} />
              </button>
              <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Página {page} de {totalPages} ({filteredLogs.length} registros)
              </span>
              <button
                className="btn-secondary"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{ padding: "0.4rem" }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
