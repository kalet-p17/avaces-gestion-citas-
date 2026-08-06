import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

export class PQRSRepository {
  static async getAll(filters = {}) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("pqrs")
          .select(`
            *,
            user:profiles!pqrs_user_id_fkey (full_name, document_number, email),
            dependency:dependencies (name, color),
            reviewer:profiles!pqrs_reviewed_by_fkey (full_name)
          `)
          .order("created_at", { ascending: false });

        if (filters.status) query = query.eq("status", filters.status);
        if (filters.category) query = query.eq("category", filters.category);
        if (filters.priority) query = query.eq("priority", filters.priority);
        if (filters.dependencyId) query = query.eq("dependency_id", filters.dependencyId);
        if (filters.userId) query = query.eq("user_id", filters.userId);

        return query;
      },
      { label: "cargar PQRS" }
    );

    if (error) throw new Error(`Error fetching PQRS: ${error.message}`);
    return data || [];
  }

  static async getById(id) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("pqrs")
        .select(`
          *,
          user:profiles!pqrs_user_id_fkey (full_name, document_number, email, phone),
          dependency:dependencies (name, color),
          reviewer:profiles!pqrs_reviewed_by_fkey (full_name)
        `)
        .eq("id", id)
        .single(),
      { label: "cargar PQRS por ID" }
    );

    if (error) throw new Error(`Error fetching PQRS: ${error.message}`);
    return data;
  }

  static async create(pqrsData) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("pqrs")
        .insert(pqrsData)
        .select(`
          *,
          user:profiles!pqrs_user_id_fkey (full_name),
          dependency:dependencies (name, color)
        `)
        .single(),
      { label: "crear PQRS" }
    );

    if (error) throw new Error(`Error creating PQRS: ${error.message}`);
    return data;
  }

  static async update(id, updates) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("pqrs")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(`
          *,
          user:profiles!pqrs_user_id_fkey (full_name),
          dependency:dependencies (name, color),
          reviewer:profiles!pqrs_reviewed_by_fkey (full_name)
        `)
        .single(),
      { label: "actualizar PQRS" }
    );

    if (error) throw new Error(`Error updating PQRS: ${error.message}`);
    return data;
  }

  static async review(id, reviewerId, status, resolutionNotes) {
    return this.update(id, {
      status,
      reviewed_by: reviewerId,
      resolution_notes: resolutionNotes,
    });
  }

  static async getStats() {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("pqrs")
        .select("status, category, priority"),
      { label: "cargar estadísticas PQRS" }
    );

    if (error) throw error;

    const stats = {
      total: data.length,
      pending: data.filter((p) => p.status === "pending").length,
      in_review: data.filter((p) => p.status === "in_review").length,
      resolved: data.filter((p) => p.status === "resolved").length,
      byCategory: {},
      byPriority: {},
    };

    data.forEach((p) => {
      stats.byCategory[p.category] = (stats.byCategory[p.category] || 0) + 1;
      stats.byPriority[p.priority] = (stats.byPriority[p.priority] || 0) + 1;
    });

    return stats;
  }
}
