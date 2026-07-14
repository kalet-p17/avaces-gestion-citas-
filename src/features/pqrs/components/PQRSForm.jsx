import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "../../../lib/supabase";
import { PQRS_TYPES, DEPENDENCIES_LIST } from "../../../shared/utils/constants";
import { Send, X } from "lucide-react";

const pqrsSchema = z.object({
  category: z.string().min(1, "Selecciona una categoría"),
  dependency_id: z.number().int().positive("Selecciona una dependencia"),
  subject: z
    .string()
    .min(5, "El asunto debe tener al menos 5 caracteres")
    .max(200, "Máximo 200 caracteres"),
  description: z
    .string()
    .min(10, "La descripción debe tener al menos 10 caracteres")
    .max(2000, "Máximo 2000 caracteres"),
  priority: z.string().min(1, "Selecciona una prioridad"),
});

export function PQRSForm({ onSubmit, onCancel }) {
  const [dependencies, setDependencies] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(pqrsSchema),
    defaultValues: {
      category: "",
      subject: "",
      description: "",
      priority: "medium",
    },
  });

  useState(() => {
    async function load() {
      const { data } = await supabase.from("dependencies").select("*");
      if (data) setDependencies(data);
    }
    load();
  }, []);

  const onFormSubmit = async (data) => {
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="pqrs-form">
      <div className="field-row">
        <div className="field">
          <label>Categoría</label>
          <select {...register("category")}>
            <option value="">Selecciona...</option>
            {PQRS_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.category && (
            <span className="error">{errors.category.message}</span>
          )}
        </div>

        <div className="field">
          <label>Prioridad</label>
          <select {...register("priority")}>
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
            <option value="critical">Crítica</option>
          </select>
          {errors.priority && (
            <span className="error">{errors.priority.message}</span>
          )}
        </div>
      </div>

      <div className="field">
        <label>Dependencia</label>
        <select {...register("dependency_id", { valueAsNumber: true })}>
          <option value="">Selecciona...</option>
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
        <label>Asunto</label>
        <input
          type="text"
          {...register("subject")}
          placeholder="Describe brevemente tu solicitud"
        />
        {errors.subject && (
          <span className="error">{errors.subject.message}</span>
        )}
      </div>

      <div className="field">
        <label>Descripción detallada</label>
        <textarea
          {...register("description")}
          rows="5"
          placeholder="Explica en detalle tu petición, queja, reclamo o solicitud..."
        />
        {errors.description && (
          <span className="error">{errors.description.message}</span>
        )}
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-secondary">
          <X size={16} />
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          <Send size={16} />
          {isSubmitting ? "Enviando..." : "Enviar PQRS"}
        </button>
      </div>
    </form>
  );
}
