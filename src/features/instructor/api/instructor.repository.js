import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

export class InstructorRepository {
  static async searchApprentices(search = "", limit = 20, offset = 0) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("profiles")
          .select("id, full_name, document_number, email, is_active, roles(name), dependencies(name)")
          .eq("role_id", 6)
          .order("full_name")
          .range(offset, offset + limit - 1);

        if (search) {
          query = query.or(`full_name.ilike.%${search}%,document_number.ilike.%${search}%`);
        }

        return query;
      },
      { label: "buscar aprendices" }
    );

    if (error) throw error;
    return data || [];
  }

  static async getApprenticeDetail(userId) {
    const { data: profile, error: profileError } = await withNetworkRetry(
      () => supabase
        .from("profiles")
        .select("*, roles(name), dependencies(name)")
        .eq("id", userId)
        .single(),
      { label: "cargar perfil de aprendiz" }
    );

    if (profileError) throw profileError;

    const { data: appointments } = await withNetworkRetry(
      () => supabase
        .from("appointments")
        .select("*, dependencies(name)")
        .eq("user_id", userId)
        .order("scheduled_date", { ascending: false })
        .limit(20),
      { label: "citar citas del aprendiz" }
    );

    const { data: novelties } = await withNetworkRetry(
      () => supabase
        .from("novelties")
        .select("*, profiles!novelties_instructor_id_fkey(full_name)")
        .eq("apprentice_id", userId)
        .order("created_at", { ascending: false }),
      { label: "cargar novedades del aprendiz" }
    );

    return {
      profile,
      appointments: appointments || [],
      novelties: novelties || [],
    };
  }

  static async createNovelty({ apprenticeId, instructorId, type, title, description, severity }) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("novelties")
        .insert({
          apprentice_id: apprenticeId,
          instructor_id: instructorId,
          novelty_type: type,
          title,
          description,
          severity,
        })
        .select("*, profiles!novelties_instructor_id_fkey(full_name)")
        .single(),
      { label: "crear novedad" }
    );

    if (error) throw error;

    await withNetworkRetry(
      () => supabase.from("notifications").insert({
        user_id: apprenticeId,
        title: "Nueva novedad registrada",
        message: `Se ha registrado una novedad: ${title}`,
        notification_type: severity === "critical" || severity === "high" ? "warning" : "info",
        link: "/dashboard",
      }),
      { label: "crear notificación" }
    );

    return data;
  }

  static async getInstructorStats(userId) {
    const [noveltiesResult, apprenticesResult, recentResult, criticalResult] = await Promise.all([
      withNetworkRetry(
        () => supabase.from("novelties").select("id", { count: "exact", head: true }).eq("instructor_id", userId),
        { label: "contar novedades totales" }
      ),
      withNetworkRetry(
        () => supabase.from("novelties").select("apprentice_id", { count: "exact", head: true }).eq("instructor_id", userId),
        { label: "contar aprendices con novedades" }
      ),
      withNetworkRetry(
        () => supabase.from("novelties").select("id", { count: "exact", head: true })
          .eq("instructor_id", userId)
          .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
        { label: "contar novedades recientes" }
      ),
      withNetworkRetry(
        () => supabase.from("novelties").select("id", { count: "exact", head: true })
          .eq("instructor_id", userId)
          .in("severity", ["high", "critical"]),
        { label: "contar novedades críticas" }
      ),
    ]);

    return {
      total_novelties: noveltiesResult.count || 0,
      total_apprentices: apprenticesResult.count || 0,
      recent_novelties: recentResult.count || 0,
      critical_novelties: criticalResult.count || 0,
    };
  }

  static async getNovelties(instructorId, filters = {}) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("novelties")
          .select("*, profiles!novelties_apprentice_id_fkey(full_name, document_number)")
          .eq("instructor_id", instructorId)
          .order("created_at", { ascending: false });

        if (filters.type) query = query.eq("novelty_type", filters.type);
        if (filters.severity) query = query.eq("severity", filters.severity);

        return query;
      },
      { label: "cargar novedades" }
    );

    if (error) throw error;
    return data || [];
  }
}
