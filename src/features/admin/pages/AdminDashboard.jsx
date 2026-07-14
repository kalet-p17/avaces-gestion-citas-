import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../providers/useAuth";
import { KPICard } from "../../../shared/components/KPICard";
import { UserManagement } from "../../../shared/components/UserManagement";
import { DependencyManagement } from "../../../shared/components/DependencyManagement";
import { AuditLogViewer } from "../../../shared/components/AuditLogviewer";
import { SystemConfigPanel } from "../../../shared/components/SystemConfigPanel";
import {
  Users,
  Building2,
  ClipboardList,
  Settings,
  BarChart3,
  Shield,
  Activity,
  Calendar,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { SkeletonKPI } from "../../../shared/components/SkeletonCard";

const TABS = [
  { id: "overview", label: "Vista General", icon: BarChart3 },
  { id: "users", label: "Usuarios", icon: Users },
  { id: "dependencies", label: "Dependencias", icon: Building2 },
  { id: "audit", label: "Auditoría", icon: ClipboardList },
  { id: "config", label: "Configuración", icon: Settings },
];

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalDependencies: 0,
    recentAudits: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [usersRes, depsRes, auditRes] = await Promise.all([
        supabase.from("profiles").select("id, is_active", { count: "exact" }),
        supabase.from("dependencies").select("id", { count: "exact" }),
        supabase
          .from("audit_logs")
          .select("id", { count: "exact" })
          .gte(
            "created_at",
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          ),
      ]);

      setStats({
        totalUsers: usersRes.count || 0,
        activeUsers:
          usersRes.data?.filter((u) => u.is_active).length || 0,
        totalDependencies: depsRes.count || 0,
        recentAudits: auditRes.count || 0,
      });
    } catch (err) {
      console.error("Error fetching admin stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-header-left">
          <div className="admin-avatar">
            <Shield size={24} />
          </div>
          <div className="admin-header-text">
            <h1>
              {greeting()}, {profile?.full_name || "Administrador"}
            </h1>
            <p>Panel de control del sistema SENA Bienestar</p>
          </div>
        </div>
        <button className="btn-secondary" onClick={fetchStats}>
          <RefreshCw size={16} />
          Actualizar
        </button>
      </header>

      {/* KPI Cards */}
      {activeTab === "overview" && (
        <section className="admin-kpi-grid">
          {loading ? (
            <>
              <SkeletonKPI />
              <SkeletonKPI />
              <SkeletonKPI />
              <SkeletonKPI />
            </>
          ) : (
            <>
              <KPICard
                title="Total Usuarios"
                value={stats.totalUsers}
                color="#3b82f6"
                subtitle="Registrados en el sistema"
              />
              <KPICard
                title="Usuarios Activos"
                value={stats.activeUsers}
                color="#22c55e"
                subtitle={`${stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0}% del total`}
              />
              <KPICard
                title="Dependencias"
                value={stats.totalDependencies}
                color="#8b5cf6"
                subtitle="Unidades organizacionales"
              />
              <KPICard
                title="Actividad Reciente"
                value={stats.recentAudits}
                color="#f59e0b"
                subtitle="Acciones en los últimos 7 días"
              />
            </>
          )}
        </section>
      )}

      {/* Quick Actions - Overview Tab */}
      {activeTab === "overview" && (
        <section className="admin-quick-actions">
          <h2>Accesos Rápidos</h2>
          <div className="admin-actions-grid">
            <button
              className="admin-action-card"
              onClick={() => setActiveTab("users")}
            >
              <div className="admin-action-icon" style={{ background: "#3b82f6" }}>
                <Users size={22} color="white" />
              </div>
              <div className="admin-action-info">
                <span className="admin-action-title">Gestionar Usuarios</span>
                <span className="admin-action-desc">
                  Crear, editar y administrar usuarios del sistema
                </span>
              </div>
              <ChevronRight size={18} className="admin-action-arrow" />
            </button>

            <button
              className="admin-action-card"
              onClick={() => setActiveTab("dependencies")}
            >
              <div className="admin-action-icon" style={{ background: "#8b5cf6" }}>
                <Building2 size={22} color="white" />
              </div>
              <div className="admin-action-info">
                <span className="admin-action-title">Dependencias</span>
                <span className="admin-action-desc">
                  Administrar unidades y departamentos
                </span>
              </div>
              <ChevronRight size={18} className="admin-action-arrow" />
            </button>

            <button
              className="admin-action-card"
              onClick={() => setActiveTab("audit")}
            >
              <div className="admin-action-icon" style={{ background: "#f59e0b" }}>
                <ClipboardList size={22} color="white" />
              </div>
              <div className="admin-action-info">
                <span className="admin-action-title">Registro de Auditoría</span>
                <span className="admin-action-desc">
                  Revisar actividad y cambios del sistema
                </span>
              </div>
              <ChevronRight size={18} className="admin-action-arrow" />
            </button>

            <button
              className="admin-action-card"
              onClick={() => setActiveTab("config")}
            >
              <div className="admin-action-icon" style={{ background: "#6b7280" }}>
                <Settings size={22} color="white" />
              </div>
              <div className="admin-action-info">
                <span className="admin-action-title">Configuración</span>
                <span className="admin-action-desc">
                  Ajustes generales del sistema
                </span>
              </div>
              <ChevronRight size={18} className="admin-action-arrow" />
            </button>
          </div>
        </section>
      )}

      {/* Tab Navigation */}
      <nav className="admin-tab-nav">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`admin-tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Tab Content */}
      <div className="admin-tab-content">
        {activeTab === "users" && <UserManagement />}
        {activeTab === "dependencies" && <DependencyManagement />}
        {activeTab === "audit" && <AuditLogViewer />}
        {activeTab === "config" && <SystemConfigPanel />}
      </div>
    </div>
  );
}
