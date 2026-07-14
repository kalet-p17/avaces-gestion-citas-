import { useState, useCallback } from "react";
import { AppointmentRepository } from "../api/appointments.repository";
import { toast } from "sonner";
import { useAuth } from "../../../providers/useAuth";

// ESTADOS DE CARGA ESPECÍFICOS (mejor UX que un genérico "loading")
const STATUS = {
  IDLE: "idle",
  CREATING: "creating",
  FETCHING: "fetching",
  UPDATING: "updating",
  ERROR: "error",
};

export function useAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const { user, profile, isAprendiz } = useAuth();

  // FETCH: Obtener citas según el rol automáticamente
  const fetchAppointments = useCallback(
    async (filters = {}) => {
      setStatus(STATUS.FETCHING);
      setError(null);

      try {
        // RBAC implícito: los filtros dependen del rol
        const roleFilters = isAprendiz()
          ? { userId: user.id }
          : { dependencyId: profile?.dependency_id };

        const data = await AppointmentRepository.fetch({
          ...roleFilters,
          ...filters,
        });
        setAppointments(data);
        return data;
      } catch (err) {
        setError(err.message);
        toast.error("Error cargando citas");
        return [];
      } finally {
        setStatus(STATUS.IDLE);
      }
    },
    [user, profile, isAprendiz],
  );

  // CREATE: Crear cita con validaciones de negocio
  const createAppointment = async (formData) => {
    setStatus(STATUS.CREATING);

    try {
      // Regla de negocio: Máximo 2 citas pendientes
      if (isAprendiz()) {
        const pendingCount = await AppointmentRepository.countPending(user.id);
        if (pendingCount >= 2) {
          throw new Error(
            "Ya tienes 2 citas pendientes. Espera a que se atienda una.",
          );
        }
      }

      // Verificar disponibilidad de horario
      const isAvailable = await AppointmentRepository.checkAvailability(
        formData.dependency_id,
        formData.scheduled_date,
        formData.scheduled_time,
      );

      if (!isAvailable) {
        throw new Error("Este horario ya está ocupado. Selecciona otro.");
      }

      // Crear la cita
      const newAppointment = await AppointmentRepository.create({
        ...formData,
        user_id: user.id,
        status: "pending",
      });

      // OPTIMISTIC UPDATE: Actualizamos UI inmediatamente
      setAppointments((prev) => [...prev, newAppointment]);
      toast.success("Cita agendada correctamente");
      return { success: true, data: newAppointment };
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      return { success: false, error: err.message };
    } finally {
      setStatus(STATUS.IDLE);
    }
  };

  // UPDATE STATUS: Cambiar estado (confirmar, completar, cancelar)
  const updateStatus = async (appointmentId, newStatus, notes = null) => {
    setStatus(STATUS.UPDATING);

    try {
      const updates = { status: newStatus };
      if (notes) updates.notes = notes;

      const updated = await AppointmentRepository.update(
        appointmentId,
        updates,
      );

      // Actualizar estado local sin recargar todo
      setAppointments((prev) =>
        prev.map((app) => (app.id === appointmentId ? updated : app)),
      );

      toast.success(
        newStatus === "confirmed"
          ? "Cita confirmada"
          : newStatus === "cancelled"
            ? "Cita cancelada"
            : "Cita actualizada",
      );
      return { success: true };
    } catch (err) {
      const msg = err?.message || "Error actualizando cita";
      console.error("updateStatus error:", err);
      toast.error(msg);
      return { success: false, error: msg };
    } finally {
      setStatus(STATUS.IDLE);
    }
  };

  // CANCEL: Cancelar cita (solo si está pending o confirmed)
  const cancelAppointment = async (appointmentId) => {
    return updateStatus(appointmentId, "cancelled");
  };

  // EDIT: Editar una cita existente
  const editAppointment = async (appointmentId, updates) => {
    setStatus(STATUS.UPDATING);

    try {
      if (updates.scheduled_date || updates.scheduled_time) {
        updates.status = "rescheduled";
      }

      const updated = await AppointmentRepository.edit(appointmentId, updates);
      setAppointments((prev) =>
        prev.map((a) => (a.id === appointmentId ? updated : a)),
      );

      toast.success("Cita actualizada correctamente");
      return { success: true, data: updated };
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      return { success: false, error: err.message };
    } finally {
      setStatus(STATUS.IDLE);
    }
  };

  // RESCHEDULE: Reprogramar una cita a nueva fecha/hora
  const rescheduleAppointment = async (appointmentId, newDate, newTime, reason) => {
    return editAppointment(appointmentId, {
      scheduled_date: newDate,
      scheduled_time: newTime,
      notes: reason,
    });
  };

  // FETCH HISTORY: Obtener historial de citas del aprendiz
  const fetchHistory = useCallback(
    async (filters = {}) => {
      setStatus(STATUS.FETCHING);
      setError(null);

      try {
        if (!user?.id) throw new Error("Usuario no autenticado");
        const data = await AppointmentRepository.fetchHistory(user.id, filters);
        return data;
      } catch (err) {
        setError(err.message);
        toast.error("Error cargando historial");
        return [];
      } finally {
        setStatus(STATUS.IDLE);
      }
    },
    [user],
  );

  return {
    appointments,
    status,
    error,
    isLoading: status === STATUS.FETCHING,
    isCreating: status === STATUS.CREATING,
    isUpdating: status === STATUS.UPDATING,
    fetchAppointments,
    createAppointment,
    updateStatus,
    cancelAppointment,
    editAppointment,
    rescheduleAppointment,
    fetchHistory,
  };
}
