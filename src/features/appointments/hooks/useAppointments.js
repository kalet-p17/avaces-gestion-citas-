import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "../../../lib/supabase";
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

// Buscar un profesional disponible en la dependencia
const findAvailableProfessional = async (dependencyId) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("dependency_id", dependencyId)
      .in("role_id", [3, 4, 5]) // PSICOLOGIA, ENFERMERIA, TRABAJO_SOCIAL
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn("No se pudo encontrar profesional:", error.message);
      return null;
    }

    return data?.id || null;
  } catch (err) {
    console.warn("Error buscando profesional:", err.message);
    return null;
  }
};

export function useAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const { user, profile, isAprendiz } = useAuth();
  const channelRef = useRef(null);

  // Subscribe to realtime changes on appointments
  useEffect(() => {
    if (!user?.id) return;

    // Para profesionales/coordinación, esperar a que el profile tenga dependency_id
    // para evitar crear el canal con un filtro inválido y luego recrearlo.
    if (!isAprendiz() && !profile?.dependency_id) return;

    let cancelled = false;
    let channel = null;

    const setupChannel = async () => {
      // Remove previous channel fully before creating new one
      if (channelRef.current) {
        try {
          await supabase.removeChannel(channelRef.current);
        } catch (err) {
          console.warn("Error removing old channel:", err.message);
        }
        channelRef.current = null;
      }

      if (cancelled) return;

      try {
        const filter = isAprendiz()
          ? `user_id=eq.${user.id}`
          : `dependency_id=eq.${profile.dependency_id}`;

        // Usar nombre único por usuario para evitar colisiones
        const channelName = `realtime:appointments:${user.id}`;

        channel = supabase
          .channel(channelName)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "appointments",
              filter,
            },
            (payload) => {
              if (cancelled) return;
              const newApt = payload.new;
              const oldApt = payload.old;

              setAppointments((prev) => {
                switch (payload.eventType) {
                  case "INSERT":
                    return [...prev, newApt];
                  case "UPDATE":
                    return prev.map((apt) =>
                      apt.id === newApt.id ? { ...apt, ...newApt } : apt,
                    );
                  case "DELETE":
                    return prev.filter((apt) => apt.id !== oldApt.id);
                  default:
                    return prev;
                }
              });
            },
          )
          .subscribe((status) => {
            if (cancelled) return;
            if (status === "SUBSCRIBED") {
              console.log("Conectado a cambios en tiempo real de citas");
            } else if (status === "CHANNEL_ERROR") {
              console.warn("Realtime no disponible para citas - usando refetch manual");
            }
          });

        if (!cancelled) {
          channelRef.current = channel;
        } else {
          await supabase.removeChannel(channel);
        }
      } catch (err) {
        console.warn("Error configurando realtime para citas:", err.message);
      }
    };

    setupChannel();

    return () => {
      cancelled = true;
      if (channelRef.current) {
        try {
          supabase.removeChannel(channelRef.current);
        } catch (err) {
          console.warn("Error limpiando canal de realtime:", err.message);
        }
        channelRef.current = null;
      }
    };
  }, [user?.id, profile?.dependency_id, isAprendiz]);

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
      // Asignar profesional de la dependencia seleccionada automáticamente
      const professionalId = await findAvailableProfessional(formData.dependency_id);

      const newAppointment = await AppointmentRepository.create({
        ...formData,
        user_id: user.id,
        professional_id: professionalId,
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

  // DELETE: Eliminar cita permanentemente (solo dueño o admin)
  const deleteAppointment = async (appointmentId) => {
    setStatus(STATUS.UPDATING);

    try {
      if (!window.confirm("¿Eliminar esta cita permanentemente? Esta acción no se puede deshacer.")) {
        return { success: false, error: "Cancelado por el usuario" };
      }

      await AppointmentRepository.delete(appointmentId);

      // Optimistic update: quitar de la lista
      setAppointments((prev) => prev.filter((app) => app.id !== appointmentId));

      toast.success("Cita eliminada");
      return { success: true };
    } catch (err) {
      const msg = err?.message || "Error eliminando cita";
      console.error("deleteAppointment error:", err);
      toast.error(msg);
      return { success: false, error: msg };
    } finally {
      setStatus(STATUS.IDLE);
    }
  };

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
    deleteAppointment,
    fetchHistory,
  };
}
