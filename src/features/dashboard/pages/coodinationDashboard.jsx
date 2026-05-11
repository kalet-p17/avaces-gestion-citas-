import { useEffect, useState } from "react";
import { useDashboard } from "../hooks/useDashboard";
import { KPICard } from "../components/KPICard";
import { DependencyChart } from "../components/DependencyChart";
import { MonthlyTrendChart } from "../components/MonthlyTrendChart";
import { ProfessionalTable } from "../components/ProfessionalTable";
import { RefreshCw, Calendar, Download } from "lucide-react";
import { format, subMonths } from "date-fns";

export default function CoordinationDashboard() {
  const {
    kpis,
    byDependency,
    monthlyTrend,
    professionals,
    loading,
    fetchAllMetrics,
    exportToCSV,
  } = useDashboard();

  const [dateRange, setDateRange] = useState({
    from: format(subMonths(new Date(), 6), "yyyy-MM-dd"),
    to: format(new Date(), "yyyy-MM-dd"),
  });

  useEffect(() => {
    fetchAllMetrics(dateRange);
  }, [dateRange, fetchAllMetrics]);

  const handleDateChange = (field, value) => {
    setDateRange((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  if (loading && !kpis) {
    return (
      <div className="loading-screen">
        Cargando dashboard...
      </div>
    );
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

          {/* FILTRO FECHAS */}
          <div className="date-filter">
            <Calendar size={18} />

            <input
              type="date"
              value={dateRange.from}
              onChange={(e) =>
                handleDateChange("from", e.target.value)
              }
            />

            <span>hasta</span>

            <input
              type="date"
              value={dateRange.to}
              onChange={(e) =>
                handleDateChange("to", e.target.value)
              }
            />
          </div>

          {/* BOTÓN ACTUALIZAR */}
          <button
            onClick={() => fetchAllMetrics(dateRange)}
            className="btn-secondary"
          >
            <RefreshCw size={18} />
            Actualizar
          </button>

          {/* BOTÓN EXPORTAR */}
          <button
            onClick={exportToCSV}
            className="btn-primary"
          >
            <Download size={18} />
            Exportar CSV
          </button>
        </div>
      </header>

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
            value={`${Math.round(
              (kpis.completed_appointments /
                kpis.total_appointments) *
                100
            )}%`}
            color="#22c55e"
            subtitle={`${kpis.completed_appointments} completadas`}
          />

          <KPICard
            title="Tiempo Promedio Espera"
            value={`${Math.round(
              kpis.avg_wait_days || 0
            )} días`}
            color="#f59e0b"
            subtitle="Desde solicitud a atención"
          />

          <KPICard
            title="No Asistencias"
            value={kpis.no_show_count}
            color="#ef4444"
            subtitle={`${Math.round(
              (kpis.no_show_count /
                kpis.total_appointments) *
                100
            )}% del total`}
          />
        </section>
      )}

      {/* GRÁFICAS */}
      <section className="charts-grid">
        <DependencyChart data={byDependency} />
        <MonthlyTrendChart data={monthlyTrend} />
      </section>

      {/* TABLA PROFESIONALES */}
      <section className="table-section">
        <ProfessionalTable data={professionals} />
      </section>
      
    </div>
  );
}