import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

export class DashboardRepository {
  static async getKPIs(dateRange) {
    const [total, completed, pending, cancelled, noShow, avgWait] = await Promise.all([
      withNetworkRetry(
        () => supabase.from("appointments").select("id", { count: "exact", head: true })
          .gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "contar citas totales" }
      ),
      withNetworkRetry(
        () => supabase.from("appointments").select("id", { count: "exact", head: true })
          .eq("status", "completed").gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "contar citas completadas" }
      ),
      withNetworkRetry(
        () => supabase.from("appointments").select("id", { count: "exact", head: true })
          .eq("status", "pending").gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "contar citas pendientes" }
      ),
      withNetworkRetry(
        () => supabase.from("appointments").select("id", { count: "exact", head: true })
          .eq("status", "cancelled").gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "contar citas canceladas" }
      ),
      withNetworkRetry(
        () => supabase.from("appointments").select("id", { count: "exact", head: true })
          .eq("status", "no_show").gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "contar no_show" }
      ),
      withNetworkRetry(
        () => supabase.from("appointments").select("scheduled_date, created_at")
          .in("status", ["completed", "confirmed"])
          .gte("scheduled_date", dateRange.from).lte("scheduled_date", dateRange.to),
        { label: "calcular tiempo promedio espera" }
      ),
    ]);

    let avgWaitDays = 0;
    if (avgWait.data && avgWait.data.length > 0) {
      const totalDays = avgWait.data.reduce((sum, apt) => {
        const diff = (new Date(apt.scheduled_date) - new Date(apt.created_at)) / (1000 * 60 * 60 * 24);
        return sum + Math.max(0, diff);
      }, 0);
      avgWaitDays = Math.round(totalDays / avgWait.data.length * 10) / 10;
    }

    return [{
      total_appointments: total.count || 0,
      completed_appointments: completed.count || 0,
      pending_appointments: pending.count || 0,
      cancelled_appointments: cancelled.count || 0,
      no_show_count: noShow.count || 0,
      avg_wait_days: avgWaitDays,
    }];
  }

  static async getAppointmentsByDependency(dateRange) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("appointments")
        .select("dependency_id, dependencies(name, color), status")
        .gte("scheduled_date", dateRange.from)
        .lte("scheduled_date", dateRange.to),
      { label: "cargar citas por dependencia" }
    );

    if (error) throw error;

    const grouped = data.reduce((acc, curr) => {
      const depName = curr.dependencies?.name || "Sin dependencia";
      const color = curr.dependencies?.color || "#999";

      if (!acc[depName]) {
        acc[depName] = { name: depName, color, total: 0, completed: 0, cancelled: 0 };
      }

      acc[depName].total++;
      if (curr.status === "completed") acc[depName].completed++;
      if (curr.status === "cancelled") acc[depName].cancelled++;

      return acc;
    }, {});

    return Object.values(grouped);
  }

  static async getMonthlyTrends(year) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("appointments")
        .select("scheduled_date, status")
        .gte("scheduled_date", `${year}-01-01`)
        .lte("scheduled_date", `${year}-12-31`)
        .order("scheduled_date"),
      { label: "cargar tendencias mensuales" }
    );

    if (error) throw error;

    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const monthlyData = {};

    months.forEach((m, i) => {
      monthlyData[i] = { month: m, total: 0, completed: 0, cancelled: 0 };
    });

    data.forEach((apt) => {
      const month = new Date(apt.scheduled_date).getMonth();
      monthlyData[month].total++;
      if (apt.status === "completed") monthlyData[month].completed++;
      if (apt.status === "cancelled") monthlyData[month].cancelled++;
    });

    return Object.values(monthlyData);
  }

  static async getTopProfessionals(dateRange) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("appointments")
        .select("professional_id, professional:profiles!appointments_professional_id_fkey(full_name), status")
        .not("professional_id", "is", null)
        .gte("scheduled_date", dateRange.from)
        .lte("scheduled_date", dateRange.to),
      { label: "cargar top profesionales" }
    );

    if (error) throw error;

    const grouped = data.reduce((acc, curr) => {
      const profId = curr.professional_id;
      const name = curr.professional?.full_name || "Sin asignar";

      if (!acc[profId]) {
        acc[profId] = { id: profId, name, total: 0, completed: 0 };
      }

      acc[profId].total++;
      if (curr.status === "completed") acc[profId].completed++;

      return acc;
    }, {});

    return Object.values(grouped)
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 10);
  }

  static async getRawDataForExport(dateRange) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("appointments")
        .select(`
          *,
          dependencies(name),
          aprendiz:profiles!appointments_user_id_fkey(full_name, document_number),
          professional:profiles!appointments_professional_id_fkey(full_name)
        `)
        .gte("scheduled_date", dateRange.from)
        .lte("scheduled_date", dateRange.to)
        .order("created_at", { ascending: false }),
      { label: "cargar datos para exportar" }
    );

    if (error) throw new Error(`Error export: ${error.message}`);
    return data;
  }
}
