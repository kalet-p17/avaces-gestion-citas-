import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { appointmentSchema } from "../validations/appointment.schema";
import { useAppointments } from "../hooks/useAppointments";
import { AppointmentRepository } from "../api/appointments.repository";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../../lib/supabase";
import { Calendar, Clock, AlertCircle } from "lucide-react";

export function AppointmentForm({ onSuccess }) {
  const { createAppointment, isCreating } = useAppointments();
  const [dependencies, setDependencies] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      dependency_id: "",
      scheduled_date: "",
      scheduled_time: "",
      reason: "",
    },
  });

  const watchedDep = watch("dependency_id");
  const watchedDate = watch("scheduled_date");

  useEffect(() => {
    async function loadDependencies() {
      const { data } = await supabase.from("dependencies").select("*");
      if (data) setDependencies(data);
    }
    loadDependencies();
  }, []);

  const loadSlots = useCallback(async (depId, date) => {
    if (!depId || !date) {
      setAvailableSlots([]);
      return;
    }

    setLoadingSlots(true);
    try {
      const slots = await AppointmentRepository.getAvailableSlots(
        Number(depId),
        date,
      );
      setAvailableSlots(slots);

      const firstAvailable = slots.find((s) => s.is_available);
      if (firstAvailable) {
        setValue("scheduled_time", firstAvailable.slot_time);
      }
    } catch (err) {
      console.error("Error loading slots:", err);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [setValue]);

  useEffect(() => {
    if (watchedDep && watchedDate) {
      loadSlots(watchedDep, watchedDate);
    } else {
      setAvailableSlots([]);
    }
  }, [watchedDep, watchedDate, loadSlots]);

  const onSubmit = async (data) => {
    const result = await createAppointment(data);
    if (result.success) {
      onSuccess?.();
    }
  };

  const formatTime = (time) => {
    if (!time) return "";
    const [h, m] = time.split(":");
    const hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${m} ${ampm}`;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="appointment-form">
      <div className="field">
        <label>
          <AlertCircle size={14} />
          Dependencia
        </label>
        <select
          {...register("dependency_id", { valueAsNumber: true })}
          onChange={(e) => {
            register("dependency_id", { valueAsNumber: true }).onChange(e);
            setValue("scheduled_date", "");
            setValue("scheduled_time", "");
          }}
        >
          <option value="">Selecciona una dependencia...</option>
          {dependencies.map((dep) => (
            <option key={dep.id} value={dep.id}>
              {dep.name}
            </option>
          ))}
        </select>
        {errors.dependency_id && (
          <span className="error">{errors.dependency_id.message}</span>
        )}
      </div>

      <div className="field">
        <label>
          <Calendar size={14} /> Fecha
        </label>
        <input
          type="date"
          {...register("scheduled_date")}
          onChange={(e) => {
            register("scheduled_date").onChange(e);
            setValue("scheduled_time", "");
          }}
          min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
        />
        {errors.scheduled_date && (
          <span className="error">{errors.scheduled_date.message}</span>
        )}
      </div>

      <div className="field">
        <label>
          <Clock size={14} /> Hora disponible
        </label>
        {loadingSlots ? (
          <div className="slots-loading">
            <div className="spinner" />
            <span>Cargando horarios disponibles...</span>
          </div>
        ) : availableSlots.length > 0 ? (
          <div className="slots-grid">
            {availableSlots.map((slot) => (
              <label
                key={slot.slot_time}
                className={`slot-option ${!slot.is_available ? "unavailable" : ""} ${watch("scheduled_time") === slot.slot_time ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  value={slot.slot_time}
                  {...register("scheduled_time")}
                  disabled={!slot.is_available}
                />
                <span className="slot-time">{formatTime(slot.slot_time)}</span>
                {slot.professional_name && (
                  <span className="slot-professional">
                    {slot.professional_name}
                  </span>
                )}
                {!slot.is_available && (
                  <span className="slot-status">Ocupado</span>
                )}
              </label>
            ))}
          </div>
        ) : watchedDep && watchedDate ? (
          <div className="slots-empty">
            <AlertCircle size={16} />
            <span>No hay horarios configurados para esta dependencia en esta fecha</span>
          </div>
        ) : (
          <div className="slots-hint">
            Selecciona una dependencia y fecha para ver los horarios disponibles
          </div>
        )}
        {errors.scheduled_time && (
          <span className="error">{errors.scheduled_time.message}</span>
        )}
      </div>

      <div className="field">
        <label>Motivo de consulta</label>
        <textarea
          {...register("reason")}
          rows="4"
          placeholder="Describe brevemente por qué necesitas la cita..."
        />
        {errors.reason && (
          <span className="error">{errors.reason.message}</span>
        )}
      </div>

      <button type="submit" disabled={isCreating} className="btn-primary">
        {isCreating ? "Agendando..." : "Solicitar Cita"}
      </button>
    </form>
  );
}
