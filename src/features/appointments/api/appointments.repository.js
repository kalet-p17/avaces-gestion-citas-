import { supabase } from "../../../lib/supabase";
import { withNetworkRetry } from "../../../lib/dbRetry";

// CLASE Repository: encapsula todo el acceso a datos de citas
// Principio SOLID: Dependency Inversion (dependemos de abstracciones)
export class AppointmentRepository {
  // CREATE: Crear nueva cita
  static async create(appointmentData) {
    const { data, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .insert([appointmentData])
          .select(
            `
        *,
        dependencies (name, color),
        profiles!appointments_professional_id_fkey (full_name)
      `,
          )
          .single(),
      { label: "crear cita" },
    );

    if (error) throw new Error(`Error creando cita: ${error.message}`);
    return data;
  }

  // READ: Obtener citas según filtros (RLS se encarga de seguridad)
  static async fetch({ userId, dependencyId, status, dateFrom, dateTo }) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase.from("appointments").select(`
        *,
        dependencies (name, color),
        profiles!appointments_user_id_fkey (full_name, document_number),
        professional:profiles!appointments_professional_id_fkey (full_name)
      `);

        // Filtros dinámicos
        if (userId) query = query.eq("user_id", userId);
        if (dependencyId) query = query.eq("dependency_id", dependencyId);
        if (status) query = query.eq("status", status);
        if (dateFrom) query = query.gte("scheduled_date", dateFrom);
        if (dateTo) query = query.lte("scheduled_date", dateTo);

        // Ordenar por fecha y hora
        query = query
          .order("scheduled_date", { ascending: true })
          .order("scheduled_time", { ascending: true });

        return query;
      },
      { label: "cargar citas" },
    );

    if (error) throw new Error(`Error fetching citas: ${error.message}`);
    return data || [];
  }

  // UPDATE: Actualizar estado o notas
  static async update(id, updates) {
    const { data, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .update(updates)
          .eq("id", id)
          .select(
            `
        *,
        dependencies (name, color),
        profiles!appointments_user_id_fkey (full_name, document_number),
        professional:profiles!appointments_professional_id_fkey (full_name)
      `,
          )
          .single(),
      { label: "actualizar cita" },
    );

    if (error) throw new Error(`Error actualizando cita: ${error.message}`);
    return data;
  }

  // CHECK AVAILABILITY: Verificar si horario está libre
  static async checkAvailability(dependencyId, date, time, excludeId = null) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("appointments")
          .select("id")
          .eq("dependency_id", dependencyId)
          .eq("scheduled_date", date)
          .eq("scheduled_time", time)
          .in("status", ["pending", "confirmed"]);

        if (excludeId) query = query.neq("id", excludeId);

        return query;
      },
      { label: "verificar disponibilidad" },
    );

    if (error) throw error;
    return data.length === 0; // true = disponible
  }

  // COUNT PENDING: Contar citas pendientes de un usuario (límite de 2)
  static async countPending(userId) {
    const { count, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("status", "pending"),
      { label: "contar citas pendientes" },
    );

    if (error) throw error;
    return count;
  }

  // GET AVAILABLE SLOTS: Obtener slots disponibles para dependencia+fecha
  static async getAvailableSlots(dependencyId, date) {
    // Intentar obtener horarios configurados de schedule_blocks
    try {
      const { data: blocks, error: blocksError } = await withNetworkRetry(
        () =>
          supabase
            .from("schedule_blocks")
            .select("start_time, end_time, professional_id")
            .eq("dependency_id", dependencyId)
            .eq("day_of_week", new Date(`${date}T12:00:00`).getDay()),
        { label: "cargar horarios" },
      );

      if (!blocksError && blocks && blocks.length > 0) {
        // Generar slots desde los bloques configurados
        const slots = [];
        for (const block of blocks) {
          const [startH, startM] = block.start_time.split(":").map(Number);
          const [endH, endM] = block.end_time.split(":").map(Number);
          const startMinutes = startH * 60 + startM;
          const endMinutes = endH * 60 + endM;

          for (let m = startMinutes; m < endMinutes; m += 30) {
            const h = Math.floor(m / 60);
            const min = m % 60;
            slots.push({
              slot_time: `${h.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`,
              is_available: true,
              professional_name: null,
              professional_id: block.professional_id || null,
            });
          }
        }
        return slots;
      }
    } catch {
      // schedule_blocks no disponible, usar fallback
    }

    // Fallback: generar slots de 8:00 a 17:00 en intervalos de 30min
    return Array.from({ length: 18 }, (_, i) => {
      const h = Math.floor(i / 2) + 8;
      const m = i % 2 === 0 ? "00" : "30";
      return {
        slot_time: `${h.toString().padStart(2, "0")}:${m}`,
        is_available: true,
        professional_name: null,
        professional_id: null,
      };
    }).filter((s) => {
      const [h] = s.slot_time.split(":").map(Number);
      return h >= 8 && h < 17;
    });
  }

  // GET DEPENDENCY SCHEDULE: Obtener horarios de una dependencia
  static async getDependencySchedule(dependencyId) {
    try {
      const { data, error } = await withNetworkRetry(
        () =>
          supabase
            .from("schedule_blocks")
            .select("*")
            .eq("dependency_id", dependencyId),
        { label: "cargar horarios de dependencia" },
      );

      if (error) throw error;
      return data || [];
    } catch {
      // Tabla schedule_blocks no existe o no tiene datos
      return [];
    }
  }

  // EDIT: Editar una cita existente (motivo, notas, fecha, hora)
  static async edit(appointmentId, updates) {
    const { data, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .update(updates)
          .eq("id", appointmentId)
          .select(
            `
        *,
        dependencies (name, color),
        profiles!appointments_professional_id_fkey (full_name)
      `,
          )
          .single(),
      { label: "editar cita" },
    );

    if (error) throw new Error(`Error editando cita: ${error.message}`);
    return data;
  }

  // RESCHEDULE: Reprogramar una cita a nueva fecha/hora
  static async reschedule(appointmentId, newDate, newTime, reason) {
    const { data, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .update({
            scheduled_date: newDate,
            scheduled_time: newTime,
            status: "rescheduled",
            notes: reason || null,
          })
          .eq("id", appointmentId)
          .select(
            `
        *,
        dependencies (name, color),
        profiles!appointments_professional_id_fkey (full_name)
      `,
          )
          .single(),
      { label: "reprogramar cita" },
    );

    if (error) throw new Error(`Error reprogramando cita: ${error.message}`);
    return data;
  }

  // FETCH HISTORY: Obtener historial completo de citas de un usuario con filtros
  static async fetchHistory(userId, filters = {}) {
    const { data, error } = await withNetworkRetry(
      () => {
        let query = supabase
          .from("appointments")
          .select(
            `
        *,
        dependencies (name, color),
        profiles!appointments_user_id_fkey (full_name, document_number),
        professional:profiles!appointments_professional_id_fkey (full_name)
      `,
          )
          .eq("user_id", userId)
          .order("scheduled_date", { ascending: false })
          .order("scheduled_time", { ascending: false });

        if (filters.status) query = query.eq("status", filters.status);
        if (filters.dependencyId)
          query = query.eq("dependency_id", filters.dependencyId);
        if (filters.dateFrom)
          query = query.gte("scheduled_date", filters.dateFrom);
        if (filters.dateTo) query = query.lte("scheduled_date", filters.dateTo);
        if (filters.search) {
          query = query.ilike("reason", `%${filters.search}%`);
        }

        return query;
      },
      { label: "cargar historial" },
    );

    if (error) throw new Error(`Error fetching historial: ${error.message}`);
    return data || [];
  }

  // DELETE: Eliminar cita permanentemente
  static async delete(id) {
    const { error } = await withNetworkRetry(
      () =>
        supabase.from("appointments").delete().eq("id", id),
      { label: "eliminar cita" },
    );

    if (error) throw new Error(`Error eliminando cita: ${error.message}`);
    return true;
  }

  // GET PROFESSIONAL KPIs: Obtener métricas del dashboard profesional
  static async getProfessionalKPIs(dependencyId) {
    const today = new Date().toISOString().split("T")[0];

    const [total, pending, completed, todayCount] = await Promise.all([
      withNetworkRetry(
        () =>
          supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("dependency_id", dependencyId),
        { label: "contar citas totales" },
      ),
      withNetworkRetry(
        () =>
          supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("dependency_id", dependencyId)
            .eq("status", "pending"),
        { label: "contar citas pendientes" },
      ),
      withNetworkRetry(
        () =>
          supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("dependency_id", dependencyId)
            .eq("status", "completed"),
        { label: "contar citas completadas" },
      ),
      withNetworkRetry(
        () =>
          supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("dependency_id", dependencyId)
            .eq("scheduled_date", today),
        { label: "contar citas de hoy" },
      ),
    ]);

    return {
      total_appointments: total.count || 0,
      pending_appointments: pending.count || 0,
      completed_appointments: completed.count || 0,
      today_appointments: todayCount.count || 0,
    };
  }

  // GET TODAY APPOINTMENTS: Obtener citas de hoy para una dependencia
  static async getTodayAppointments(dependencyId) {
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await withNetworkRetry(
      () =>
        supabase
          .from("appointments")
          .select(
            `
            id, status, scheduled_date, scheduled_time, reason, notes,
            profiles!appointments_user_id_fkey(full_name, document_number),
            dependencies(name, color)
          `,
          )
          .eq("dependency_id", dependencyId)
          .eq("scheduled_date", today)
          .order("scheduled_time")
          .limit(20),
      { label: "cargar citas de hoy" },
    );

    if (error) throw error;
    return data || [];
  }
}
