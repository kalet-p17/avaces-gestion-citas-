import { useEffect, useState, lazy, Suspense } from "react";
import { useDashboard } from "../../appointments/hooks/useDashboard";
import { KPICard } from "../../../shared/components/KPICard";
// recharts es pesado (~130KB): se carga de forma diferida en su propio chunk.
const DependencyChar = lazy(() =>
  import("../../../shared/components/DependencyChar"),
);
const MonthlyTrendChart = lazy(() =>
  import("../../../shared/MonthlyTrendChart"),
);
const ProfessionalTable = lazy(() =>
  import("../../../shared/components/ProfessionalTable"),
);
import { ActivityManagement } from "../../activities/components/ActivityManagement";
import { RefreshCw, Calendar, Download, BarChart3, ClipboardList } from "lucide-react";
import { format, subMonths } from "date-fns";
import { exportToCSV, exportToExcel, exportToPDF } from "../../../shared/utils/exportUtils";

export default function CoordinationDashboard() {
  const {
    kpis,
    byDependency,
    monthlyTrend,
    professionals,
    loading,
    fetchAllMetrics,
  } = useDashboard();

  const [dateRange, setDateRange] = useState({
    from: format(subMonths(new Date(), 6), "yyyy-MM-dd"),
    to: format(new Date(), "yyyy-MM-dd"),
  });

  const [activeTab, setActiveTab] = useState("overview");
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    fetchAllMetrics(dateRange);
  }, [dateRange, fetchAllMetrics]);

  useEffect(() => {
    if (!showExportMenu) return;
    const close = () => setShowExportMenu(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [showExportMenu]);

  const handleDateChange = (field, value) => {
    setDateRange((prev) => ({ ...prev, [field]: value }));
  };

  const handleExport = (format_type) => {
    const exportData = professionals?.map((p) => ({
      Nombre: p.name,
      Dependencia: p.dependency_name,
      Completadas: p.completed,
      Total: p.total,
      Eficiencia: `${p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0}%`,
    })) || [];

    switch (format_type) {
      case "csv":
        exportToCSV(exportData, "reporte_coordinacion");
        break;
      case "excel":
        exportToExcel(exportData, "reporte_coordinacion");
        break;
      case "pdf":
        exportToPDF(exportData, "Reporte de Coordinación - SENA Bienestar");
        break;
    }
  };

  if (loading && !kpis) {
    return <div className="loading-screen">Cargando dashboard...</div>;
  }

  return (
    <div className="coordination-dashboard">
      {/* HEADER */}
      <header className="dashboard-header">
        <div>
          <h1>Panel de Coordinación</h1>
          <p>Vista general del bienestar institucional</p>
        </div>

        <div className="header-actions">
          <div className="date-filter">
            <Calendar size={18} />
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => handleDateChange("from", e.target.value)}
            />
            <span>hasta</span>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => handleDateChange("to", e.target.value)}
            />
          </div>

          <button onClick={() => fetchAllMetrics(dateRange)} className="btn-secondary">
            <RefreshCw size={18} />
            Actualizar
          </button>

          <div className="export-dropdown" style={{ position: "relative" }}>
            <button className="btn-primary" onClick={(e) => { e.stopPropagation(); setShowExportMenu(!showExportMenu); }}>
              <Download size={18} />
              Exportar
            </button>
            {showExportMenu && (
              <div className="export-menu" style={{ position: "absolute", top: "100%", right: 0, background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 8, padding: 4, zIndex: 20, minWidth: 140 }}>
                <button className="btn-dropdown-item" onClick={() => { handleExport("csv"); setShowExportMenu(false); }}>CSV</button>
                <button className="btn-dropdown-item" onClick={() => { handleExport("excel"); setShowExportMenu(false); }}>Excel</button>
                <button className="btn-dropdown-item" onClick={() => { handleExport("pdf"); setShowExportMenu(false); }}>PDF</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* TABS */}
      <nav className="admin-tab-nav">
        <button
          className={`admin-tab ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <BarChart3 size={18} />
          Métricas
        </button>
        <button
          className={`admin-tab ${activeTab === "activities" ? "active" : ""}`}
          onClick={() => setActiveTab("activities")}
        >
          <ClipboardList size={18} />
          Actividades
        </button>
      </nav>

      {/* TAB: Overview */}
      {activeTab === "overview" && (
        <>
          {/* KPI CARDS */}
          {kpis && (
            <section className="kpi-grid">
              <KPICard
                title="Total Citas"
                value={kpis.total_appointments}
                color="#3b82f6"
                subtitle="En período seleccionado"
              />

              <KPICard
                title="Tasa de Cumplimiento"
                value={`${kpis.total_appointments > 0 ? Math.round((kpis.completed_appointments / kpis.total_appointments) * 100) : 0}%`}
                color="#22c55e"
                subtitle={`${kpis.completed_appointments} completadas`}
              />

              <KPICard
                title="Tiempo Promedio Espera"
                value={`${Math.round(kpis.avg_wait_days || 0)} días`}
                color="#f59e0b"
                subtitle="Desde solicitud a atención"
              />

              <KPICard
                title="No Asistencias"
                value={kpis.no_show_count}
                color="#ef4444"
                subtitle={`${kpis.total_appointments > 0 ? Math.round((kpis.no_show_count / kpis.total_appointments) * 100) : 0}% del total`}
              />
            </section>
          )}

          {/* GRÁFICAS */}
          <Suspense fallback={<div className="loading-screen">Cargando gráficas…</div>}>
            <section className="charts-grid">
              <DependencyChar data={byDependency} />
              <MonthlyTrendChart data={monthlyTrend} />
            </section>
          </Suspense>

          {/* TABLA PROFESIONALES */}
          <Suspense fallback={<div className="loading-screen">Cargando tabla…</div>}>
            <section className="table-section">
              <ProfessionalTable data={professionals} />
            </section>
          </Suspense>
        </>
      )}

      {/* TAB: Activities */}
      {activeTab === "activities" && <ActivityManagement />}
    </div>
  );
}
