import { useState, useEffect } from "react";
import { useAdmin } from "../hooks/useAdmin";
import { X, UserPlus, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { ROLES_LIST, ROLE_IDS, DEPENDENCY_IDS } from "../utils/constants";

// Mapeo de roles a dependencias por defecto
const ROLE_DEPENDENCY_MAP = {
  [ROLE_IDS.SUPERADMIN]: DEPENDENCY_IDS.GENERAL,
  [ROLE_IDS.COORDINACION]: DEPENDENCY_IDS.BIENESTAR,
  [ROLE_IDS.PSICOLOGIA]: DEPENDENCY_IDS.PSICOLOGIA,
  [ROLE_IDS.ENFERMERIA]: DEPENDENCY_IDS.ENFERMERIA,
  [ROLE_IDS.TRABAJO_SOCIAL]: DEPENDENCY_IDS.TRABAJO_SOCIAL,
  [ROLE_IDS.APRENDIZ]: DEPENDENCY_IDS.GENERAL,
};

export function CreateUserModal({ onClose }) {
  const { createUser } = useAdmin();
  const [dependencies, setDependencies] = useState([]);
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    full_name: "",
    document_number: "",
    roleId: ROLE_IDS.APRENDIZ,
    dependencyId: DEPENDENCY_IDS.GENERAL,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from("dependencies").select("id, name").then(({ data }) => {
      setDependencies(data || []);
    });
  }, []);

  // Auto-seleccionar dependencia cuando cambia el rol
  useEffect(() => {
    const defaultDependency = ROLE_DEPENDENCY_MAP[form.roleId];
    if (defaultDependency) {
      setForm((prev) => ({ ...prev, dependencyId: defaultDependency }));
    }
  }, [form.roleId]);

  const validateForm = () => {
    const newErrors = {};

    if (!form.full_name.trim()) {
      newErrors.full_name = "El nombre es requerido";
    }

    if (!form.email.trim()) {
      newErrors.email = "El email es requerido";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Email inválido";
    }

    if (!form.password) {
      newErrors.password = "La contraseña es requerida";
    } else if (form.password.length < 6) {
      newErrors.password = "Mínimo 6 caracteres";
    }

    if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Las contraseñas no coinciden";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Limpiar error del campo
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      await createUser({
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        document_number: form.document_number || null,
        roleId: form.roleId,
        dependencyId: form.dependencyId,
      });
      onClose();
    } catch {
      // error already toasted by hook
    } finally {
      setLoading(false);
    }
  };

  const selectedRole = ROLES_LIST.find((r) => r.id === form.roleId);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <UserPlus size={20} />
            <h2>Crear nuevo usuario</h2>
          </div>
          <button className="btn-icon" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="field">
            <label htmlFor="create-fullname">
              Nombre completo <span className="required">*</span>
            </label>
            <input
              id="create-fullname"
              type="text"
              value={form.full_name}
              onChange={(e) => handleChange("full_name", e.target.value)}
              placeholder="Ej: Juan Pérez López"
              className={errors.full_name ? "error" : ""}
            />
            {errors.full_name && (
              <span className="field-error">{errors.full_name}</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="create-document">Número de documento</label>
            <input
              id="create-document"
              type="text"
              value={form.document_number}
              onChange={(e) => handleChange("document_number", e.target.value)}
              placeholder="Ej: 1234567890"
            />
          </div>

          <div className="field">
            <label htmlFor="create-email">
              Correo electrónico <span className="required">*</span>
            </label>
            <input
              id="create-email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="usuario@ejemplo.com"
              className={errors.email ? "error" : ""}
            />
            {errors.email && (
              <span className="field-error">{errors.email}</span>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="create-password">
                Contraseña <span className="required">*</span>
              </label>
              <input
                id="create-password"
                type="password"
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className={errors.password ? "error" : ""}
              />
              {errors.password && (
                <span className="field-error">{errors.password}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="create-confirm">
                Confirmar <span className="required">*</span>
              </label>
              <input
                id="create-confirm"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                placeholder="Repetir contraseña"
                className={errors.confirmPassword ? "error" : ""}
              />
              {errors.confirmPassword && (
                <span className="field-error">{errors.confirmPassword}</span>
              )}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="create-role">Rol</label>
              <select
                id="create-role"
                value={form.roleId}
                onChange={(e) => handleChange("roleId", Number(e.target.value))}
              >
                {ROLES_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              {selectedRole && (
                <span className="field-hint">
                  Se asignará a dependencia:{" "}
                  {dependencies.find((d) => d.id === form.dependencyId)?.name}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="create-dependency">Dependencia</label>
              <select
                id="create-dependency"
                value={form.dependencyId}
                onChange={(e) =>
                  handleChange("dependencyId", Number(e.target.value))
                }
              >
                {dependencies.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creando...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Crear Usuario
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
