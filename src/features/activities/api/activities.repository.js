import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

export class ActivityRepository {
  static async getActivities({ dependencyId, status, search, page = 1, limit = 20 } = {}) {
    const { data, error, count } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("activities")
          .select("*, dependencies(name, color), profiles!activities_created_by_fkey(full_name)", {
            count: "exact",
          });

        if (dependencyId) query = query.eq("dependency_id", dependencyId);
        if (status) query = query.eq("status", status);
        if (search) query = query.ilike("title", `%${search}%`);

        const from = (page - 1) * limit;
        return query
          .order("start_date", { ascending: false })
          .range(from, from + limit - 1);
      },
      { label: "cargar actividades" }
    );

    if (error) throw error;
    return { activities: data, total: count, page, totalPages: Math.ceil(count / limit) };
  }

  static async create(activityData) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activities")
        .insert([activityData])
        .select("*, dependencies(name, color)")
        .single(),
      { label: "crear actividad" }
    );

    if (error) throw error;
    return data;
  }

  static async update(id, updates) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activities")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single(),
      { label: "actualizar actividad" }
    );

    if (error) throw error;
    return data;
  }

  static async enroll(activityId, userId) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activity_enrollments")
        .insert({ activity_id: activityId, user_id: userId })
        .select()
        .single(),
      { label: "inscribirse en actividad" }
    );

    if (error) throw error;
    return data;
  }

  static async cancelEnrollment(activityId, userId) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activity_enrollments")
        .update({ status: "cancelled" })
        .eq("activity_id", activityId)
        .eq("user_id", userId)
        .select()
        .single(),
      { label: "cancelar inscripción" }
    );

    if (error) throw error;
    return data;
  }

  static async getUserEnrollments(userId) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activity_enrollments")
        .select("*, activities(*, dependencies(name, color))")
        .eq("user_id", userId)
        .order("enrolled_at", { ascending: false }),
      { label: "cargar inscripciones" }
    );

    if (error) throw error;
    return data || [];
  }

  static async isEnrolled(activityId, userId) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("activity_enrollments")
        .select("id")
        .eq("activity_id", activityId)
        .eq("user_id", userId)
        .neq("status", "cancelled")
        .maybeSingle(),
      { label: "verificar inscripción" }
    );

    if (error) throw error;
    return !!data;
  }
}
