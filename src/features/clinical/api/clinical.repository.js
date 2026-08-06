import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

export class ClinicalRepository {
  static async fetchRecords(apprenticeId = null) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("clinical_history")
          .select(
            `*,
            apprentice:profiles!clinical_history_apprentice_id_fkey(full_name, document_number),
            professional:profiles!clinical_history_professional_id_fkey(full_name),
            dependencies(name)`,
          )
          .order("created_at", { ascending: false });

        if (apprenticeId) {
          query = query.eq("apprentice_id", apprenticeId);
        }

        return query;
      },
      { label: "cargar historial clínico" }
    );

    if (error) throw new Error(`Error fetching clinical records: ${error.message}`);
    return data || [];
  }

  static async fetchApprentices() {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("profiles")
        .select("id, full_name, document_number, dependencies(name)")
        .eq("role_id", 6)
        .eq("is_active", true)
        .order("full_name"),
      { label: "cargar aprendices" }
    );

    if (error) throw new Error(`Error fetching apprentices: ${error.message}`);
    return data || [];
  }

  static async createRecord(recordData) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("clinical_history")
        .insert([recordData])
        .select(
          `*,
          apprentice:profiles!clinical_history_apprentice_id_fkey(full_name, document_number),
          professional:profiles!clinical_history_professional_id_fkey(full_name),
          dependencies(name)`,
        )
        .single(),
      { label: "crear registro clínico" }
    );

    if (error) throw new Error(`Error creating clinical record: ${error.message}`);
    return data;
  }

  static async updateRecord(id, updates) {
    const { data, error } = await withNetworkRetry(
      () => supabase
        .from("clinical_history")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single(),
      { label: "actualizar registro clínico" }
    );

    if (error) throw new Error(`Error updating clinical record: ${error.message}`);
    return data;
  }

  static async deleteRecord(id) {
    const { error } = await withNetworkRetry(
      () => supabase.from("clinical_history").delete().eq("id", id),
      { label: "eliminar registro clínico" }
    );

    if (error) throw new Error(`Error deleting clinical record: ${error.message}`);
  }
}
