import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { isWeekend, isPast, startOfDay, differenceInHours } from "date-fns";
import { Save, X, Calendar, Clock, AlertTriangle } from "lucide-react";

const editSchema = z.object({
  scheduled_date: z
    .string()
    .min(1, "Selecciona una fecha")
    .refine((date) => !isWeekend(new Date(date)), {
      message: "No se agendan citas los fines de semana",
    })
    .refine((date) => !isPast(startOfDay(new Date(date))), {
      message: "No puedes agendar en fechas pasadas",
    }),

  scheduled_time: z
    .string()
    .regex(/^([0-9]{2}):([0-9]{2})$/, "Formato de hora inválido")
    .refine(
      (time) => {
        const [hours] = time.split(":").map(Number);
        return hours >= 8 && hours < 17;
      },
      { message: "Horario debe ser entre 8:00 AM y 5:00 PM" },
    ),

  reason: z
    .string()
    .min(10, "Describe tu situación en al menos 10 caracteres")
    .max(500, "Máximo 500 caracteres"),

  notes: z.string().max(1000).optional(),
});

export function AppointmentEditForm({ appointment, onSuccess, onCancel, editAppointment, isUpdating }) {
  const [dependencies, setDependencies] = useState([]);
  const [hasDateChange, setHasDateChange] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      dependency_id: appointment.dependency_id,
      scheduled_date: appointment.scheduled_date,
      scheduled_time: appointment.scheduled_time?.slice(0, 5),
      reason: appointment.reason || "",
      notes: appointment.notes || "",
    },
  });

  const watchedDate = watch("scheduled_date");
  const watchedTime = watch("scheduled_time");

  useEffect(() => {
    const dateChanged = watchedDate !== appointment.scheduled_date;
    const timeChanged = watchedTime !== appointment.scheduled_time?.slice(0, 5);
    setHasDateChange(dateChanged || timeChanged);
  }, [watchedDate, watchedTime, appointment]);

  useEffect(() => {
    async function loadDependencies() {
      const { data } = await supabase.from("dependencies").select("*");
      if (data) setDependencies(data);
    }
    loadDependencies();
  }, []);

  const onSubmit = async (data) => {
    const updates = {
      reason: data.reason,
      notes: data.notes || null,
    };

    if (hasDateChange) {
      updates.scheduled_date = data.scheduled_date;
      updates.scheduled_time = data.scheduled_time;
    }

    const result = await editAppointment(appointment.id, updates);
    if (result.success) {
      onSuccess?.();
    }
  };

  const appointmentDateTime = new Date(
    `${appointment.scheduled_date}T${appointment.scheduled_time}`,
  );
  const hoursUntil = differenceInHours(appointmentDateTime, new Date());
  const canEdit = hoursUntil >= 2;

  if (!canEdit) {
    return (
      <div className="edit-form-notice">
        <AlertTriangle size={20} />
        <p>No se puede editar esta cita porque faltan menos de 2 horas para su inicio.</p>
        <button onClick={onCancel} className="btn-secondary">
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="appointment-form">
      {hasDateChange && (
        <div className="edit-notice">
          <AlertTriangle size={16} />
          <span>
            Al cambiar fecha u hora, el estado cambiará a{" "}
            <strong>Reprogramada</strong> y se notificará al profesional.
          </span>
        </div>
      )}

      <div className="field">
        <label>
          <Calendar size={14} /> Dependencia
        </label>
        <select {...register("dependency_id", { valueAsNumber: true })} disabled>
          {dependencies.map((dep) => (
            <option key={dep.id} value={dep.id}>
              {dep.name}
            </option>
          ))}
        </select>
        <small className="field-hint">La dependencia no se puede cambiar</small>
      </div>

      <div className="field-row">
        <div className="field">
          <label>
            <Calendar size={14} /> Fecha
          </label>
          <input type="date" {...register("scheduled_date")} />
          {errors.scheduled_date && (
            <span className="error">{errors.scheduled_date.message}</span>
          )}
        </div>

        <div className="field">
          <label>
            <Clock size={14} /> Hora
          </label>
          <select {...register("scheduled_time")}>
            {Array.from({ length: 9 }, (_, i) => {
              const hour = (8 + i).toString().padStart(2, "0");
              return (
                <option key={hour} value={`${hour}:00`}>
                  {hour}:00
                </option>
              );
            })}
          </select>
          {errors.scheduled_time && (
            <span className="error">{errors.scheduled_time.message}</span>
          )}
        </div>
      </div>

      <div className="field">
        <label>Motivo de consulta</label>
        <textarea
          {...register("reason")}
          rows="3"
          placeholder="Describe brevemente por qué necesitas la cita..."
        />
        {errors.reason && (
          <span className="error">{errors.reason.message}</span>
        )}
      </div>

      <div className="field">
        <label>Notas adicionales (opcional)</label>
        <textarea
          {...register("notes")}
          rows="2"
          placeholder="Información adicional relevante..."
        />
        {errors.notes && (
          <span className="error">{errors.notes.message}</span>
        )}
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-secondary">
          <X size={16} />
          Cancelar
        </button>
        <button type="submit" disabled={isUpdating} className="btn-primary">
          <Save size={16} />
          {isUpdating ? "Guardando..." : hasDateChange ? "Reprogramar Cita" : "Guardar Cambios"}
        </button>
      </div>
    </form>
  );
}
