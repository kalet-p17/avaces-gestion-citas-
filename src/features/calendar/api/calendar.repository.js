import { supabase } from "../../../lib/supabase";

export class CalendarRepository {
  static async fetchAppointments({ userId, dependencyId, startDate, endDate }) {
    let query = supabase
      .from("appointments")
      .select(
        `*, dependencies(name, color), profiles!appointments_user_id_fkey(full_name, document_number)`,
      );

    if (dependencyId) {
      query = query.eq("dependency_id", dependencyId);
    } else if (userId) {
      query = query.eq("user_id", userId);
    }

    if (startDate) {
      query = query.gte("scheduled_date", startDate);
    }
    if (endDate) {
      query = query.lte("scheduled_date", endDate);
    }

    const { data, error } = await query
      .order("scheduled_date")
      .order("scheduled_time");

    if (error) throw new Error(`Error fetching calendar appointments: ${error.message}`);
    return data || [];
  }

  static async fetchAppointmentsForDay(date, dependencyId = null) {
    let query = supabase
      .from("appointments")
      .select(
        `*, dependencies(name, color), profiles!appointments_user_id_fkey(full_name, document_number)`,
      )
      .eq("scheduled_date", date);

    if (dependencyId) {
      query = query.eq("dependency_id", dependencyId);
    }

    const { data, error } = await query.order("scheduled_time");
    if (error) throw new Error(`Error fetching day appointments: ${error.message}`);
    return data || [];
  }

  static async fetchAppointmentById(id) {
    const { data, error } = await supabase
      .from("appointments")
      .select(
        `*,
        dependencies(name, color),
        profiles!appointments_user_id_fkey(full_name, document_number)`,
      )
      .eq("id", id)
      .single();

    if (error) throw new Error(`Error fetching appointment: ${error.message}`);
    return data;
  }
}
