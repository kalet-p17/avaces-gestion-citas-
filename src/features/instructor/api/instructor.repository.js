import { supabase } from "../../../lib/supabase";

export class InstructorRepository {
  static async searchApprentices(search = "", limit = 20, offset = 0) {
    let query = supabase
      .from("profiles")
      .select("id, full_name, document_number, email, is_active, roles(name), dependencies(name)")
      .eq("role_id", 6)
      .order("full_name")
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,document_number.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  static async getApprenticeDetail(userId) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*, roles(name), dependencies(name)")
      .eq("id", userId)
      .single();

    if (profileError) throw profileError;

    const { data: appointments } = await supabase
      .from("appointments")
      .select("*, dependencies(name)")
      .eq("user_id", userId)
      .order("scheduled_date", { ascending: false })
      .limit(20);

    const { data: novelties } = await supabase
      .from("novelties")
      .select("*, profiles!novelties_instructor_id_fkey(full_name)")
      .eq("apprentice_id", userId)
      .order("created_at", { ascending: false });

    return {
      profile,
      appointments: appointments || [],
      novelties: novelties || [],
    };
  }

  static async createNovelty({ apprenticeId, instructorId, type, title, description, severity }) {
    const { data, error } = await supabase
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
      .single();

    if (error) throw error;

    await supabase.from("notifications").insert({
      user_id: apprenticeId,
      title: "Nueva novedad registrada",
      message: `Se ha registrado una novedad: ${title}`,
      notification_type: severity === "critical" || severity === "high" ? "warning" : "info",
      link: "/dashboard",
    });

    return data;
  }

  static async getInstructorStats(userId) {
    const [noveltiesResult, apprenticesResult, recentResult, criticalResult] = await Promise.all([
      supabase.from("novelties").select("id", { count: "exact", head: true }).eq("instructor_id", userId),
      supabase.from("novelties").select("apprentice_id", { count: "exact", head: true }).eq("instructor_id", userId),
      supabase.from("novelties").select("id", { count: "exact", head: true })
        .eq("instructor_id", userId)
        .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      supabase.from("novelties").select("id", { count: "exact", head: true })
        .eq("instructor_id", userId)
        .in("severity", ["high", "critical"]),
    ]);

    return {
      total_novelties: noveltiesResult.count || 0,
      total_apprentices: apprenticesResult.count || 0,
      recent_novelties: recentResult.count || 0,
      critical_novelties: criticalResult.count || 0,
    };
  }

  static async getNovelties(instructorId, filters = {}) {
    let query = supabase
      .from("novelties")
      .select("*, profiles!novelties_apprentice_id_fkey(full_name, document_number)")
      .eq("instructor_id", instructorId)
      .order("created_at", { ascending: false });

    if (filters.type) query = query.eq("novelty_type", filters.type);
    if (filters.severity) query = query.eq("severity", filters.severity);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }
}
