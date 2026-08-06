import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "../../../providers/useAuth";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  FileText,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Users,
  Shield,
  Building2,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Stethoscope,
  BarChart3,
  Sparkles,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import {
  ROLES_LIST,
  ROLE_IDS,
  DEPENDENCIES_LIST,
  DEPENDENCY_IDS,
} from "../../../shared/utils/constants";

// Mapeo de roles a dependencias por defecto
const ROLE_DEPENDENCY_MAP = {
  [ROLE_IDS.SUPERADMIN]: DEPENDENCY_IDS.GENERAL,
  [ROLE_IDS.COORDINACION]: DEPENDENCY_IDS.BIENESTAR,
  [ROLE_IDS.PSICOLOGIA]: DEPENDENCY_IDS.PSICOLOGIA,
  [ROLE_IDS.ENFERMERIA]: DEPENDENCY_IDS.ENFERMERIA,
  [ROLE_IDS.TRABAJO_SOCIAL]: DEPENDENCY_IDS.TRABAJO_SOCIAL,
  [ROLE_IDS.APRENDIZ]: DEPENDENCY_IDS.GENERAL,
};

// Roles que pueden ser creados por administradores (todos)
const ADMIN_CREATED_ROLES = ROLES_LIST;

export default function Register() {
  const { user, profile, signUp } = useAuth();
  const navigate = useNavigate();

  // Determinar si el usuario actual es administrador
  const isAdmin =
    user && profile && [ROLE_IDS.SUPERADMIN, ROLE_IDS.COORDINACION].includes(profile.role_id);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    full_name: "",
    document_number: "",
    roleId: ROLE_IDS.APRENDIZ,
    dependencyId: DEPENDENCY_IDS.GENERAL,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [dependencies, setDependencies] = useState([]);

  const { error: authError } = useAuth();

  // Cargar dependencias
  useEffect(() => {
    supabase
      .from("dependencies")
      .select("id, name")
      .then(({ data }) => {
        setDependencies(data || []);
      });
  }, []);

  // Auto-seleccionar dependencia cuando cambia el rol
  useEffect(() => {
    const defaultDependency = ROLE_DEPENDENCY_MAP[formData.roleId];
    if (defaultDependency) {
      setFormData((prev) => ({ ...prev, dependencyId: defaultDependency }));
    }
  }, [formData.roleId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.full_name.trim()) {
      setValidationError("El nombre completo es requerido");
      return false;
    }

    if (!formData.email.trim()) {
      setValidationError("El email es requerido");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setValidationError("Email inválido");
      return false;
    }

    if (formData.password.length < 6) {
      setValidationError("La contraseña debe tener al menos 6 caracteres");
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setValidationError("Las contraseñas no coinciden");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (isAdmin) {
        // Modo administrador: usar Edge Function
        const { data, error } = await supabase.functions.invoke("create-user", {
          body: {
            email: formData.email,
            password: formData.password,
            full_name: formData.full_name,
            document_number: formData.document_number || null,
            role_id: formData.roleId,
            dependency_id: formData.dependencyId,
          },
        });

        if (error) {
          throw new Error(error.message || "Error al crear usuario");
        }

        if (!data.success) {
          throw new Error(data.error || "Error al crear usuario");
        }

        toast.success("Usuario creado exitosamente");
        navigate("/admin");
      } else {
        // Modo público: registro con rol seleccionado
        const result = await signUp(formData.email, formData.password, {
          full_name: formData.full_name,
          document_number: formData.document_number,
          role_id: formData.roleId,
          dependency_id: formData.dependencyId,
        });

        if (result.success) {
          toast.success("¡Registro exitoso! Iniciando sesión...");
          navigate("/login");
        }
      }
    } catch (err) {
      setValidationError(err.message || "Error al procesar la solicitud");
    } finally {
      setLoading(false);
    }
  };

  const errorMessage = validationError || authError;

  return (
    <div className="login-centered">
      {/* Fondo decorativo */}
      <div className="login-bg-pattern"></div>
      <div className="login-bg-gradient"></div>

      {/* Tarjeta central */}
      <div className="login-card-centered register-card">
        {/* Header con logo */}
        <div className="login-card-header">
          <div className="login-logo">
            <div className="login-logo-icon">
              <img src="/logoSena.png" alt="SENA" />
            </div>
            <div className="login-logo-text">
              <span className="logo-sena">SENA</span>
              <span className="logo-bienestar">Bienestar</span>
            </div>
          </div>
          <h1>{isAdmin ? "Crear Usuario" : "Crear Cuenta"}</h1>
          <p>
            {isAdmin
              ? "Registra un nuevo profesional o coordinador en el sistema"
              : "SENA Bienestar — Agenda tus citas de bienestar"}
          </p>
        </div>

        {/* Indicador de modo admin */}
        {isAdmin && (
          <div className="admin-mode-badge">
            <Shield size={14} />
            <span>Modo Administrador</span>
          </div>
        )}

        {/* Error */}
        {errorMessage && (
          <div className="login-error-centered">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Formulario */}
        <form className="login-form-centered" onSubmit={handleSubmit}>
          {/* Nombre completo */}
          <div
            className={`login-field-centered ${
              focusedField === "full_name" ? "focused" : ""
            } ${formData.full_name ? "has-value" : ""}`}
          >
            <label htmlFor="reg-fullname">
              Nombre completo <span className="required">*</span>
            </label>
            <div className="input-wrapper-centered">
              <User size={18} className="input-icon-centered" />
              <input
                id="reg-fullname"
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                onFocus={() => setFocusedField("full_name")}
                onBlur={() => setFocusedField(null)}
                placeholder="Ej: Juan Pérez López"
                required
              />
            </div>
          </div>

          {/* Número de documento */}
          <div
            className={`login-field-centered ${
              focusedField === "document_number" ? "focused" : ""
            } ${formData.document_number ? "has-value" : ""}`}
          >
            <label htmlFor="reg-document">Número de documento</label>
            <div className="input-wrapper-centered">
              <FileText size={18} className="input-icon-centered" />
              <input
                id="reg-document"
                type="text"
                name="document_number"
                value={formData.document_number}
                onChange={handleChange}
                onFocus={() => setFocusedField("document_number")}
                onBlur={() => setFocusedField(null)}
                placeholder="Ej: 1234567890"
              />
            </div>
          </div>

          {/* Email */}
          <div
            className={`login-field-centered ${
              focusedField === "email" ? "focused" : ""
            } ${formData.email ? "has-value" : ""}`}
          >
            <label htmlFor="reg-email">
              Email institucional <span className="required">*</span>
            </label>
            <div className="input-wrapper-centered">
              <Mail size={18} className="input-icon-centered" />
              <input
                id="reg-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(null)}
                placeholder="tu.email@soy.sena.edu.co"
                required
              />
            </div>
          </div>

          {/* Contraseña */}
          <div
            className={`login-field-centered ${
              focusedField === "password" ? "focused" : ""
            } ${formData.password ? "has-value" : ""}`}
          >
            <label htmlFor="reg-password">
              Contraseña <span className="required">*</span>
            </label>
            <div className="input-wrapper-centered">
              <Lock size={18} className="input-icon-centered" />
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
                placeholder="Mínimo 6 caracteres"
                required
              />
              <button
                type="button"
                className="password-toggle-centered"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Confirmar contraseña */}
          <div
            className={`login-field-centered ${
              focusedField === "confirmPassword" ? "focused" : ""
            } ${formData.confirmPassword ? "has-value" : ""}`}
          >
            <label htmlFor="reg-confirm">
              Confirmar contraseña <span className="required">*</span>
            </label>
            <div className="input-wrapper-centered">
              <Lock size={18} className="input-icon-centered" />
              <input
                id="reg-confirm"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                onFocus={() => setFocusedField("confirmPassword")}
                onBlur={() => setFocusedField(null)}
                placeholder="Repetir contraseña"
                required
              />
              <button
                type="button"
                className="password-toggle-centered"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                tabIndex={-1}
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Selección de rol (solo visible para admin) */}
          {isAdmin && (
            <>
              <div className="admin-fields-divider">
                <span>Rol del usuario</span>
              </div>

              {/* Rol */}
              <div
                className={`login-field-centered ${
                  focusedField === "roleId" ? "focused" : ""
                }`}
              >
                <label htmlFor="reg-role">
                  Rol <span className="required">*</span>
                </label>
                <div className="input-wrapper-centered">
                  <Users size={18} className="input-icon-centered" />
                  <select
                    id="reg-role"
                    name="roleId"
                    value={formData.roleId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        roleId: Number(e.target.value),
                      }))
                    }
                    onFocus={() => setFocusedField("roleId")}
                    onBlur={() => setFocusedField(null)}
                    className="select-centered"
                  >
                    {ADMIN_CREATED_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="field-hint">
                  Se asignará a dependencia:{" "}
                  {dependencies.find((d) => d.id === formData.dependencyId)
                    ?.name || "Cargando..."}
                </span>
              </div>
            </>
          )}

          {/* Dependencia (solo visible para admin) */}
          {isAdmin && (
            <div
              className={`login-field-centered ${
                focusedField === "dependencyId" ? "focused" : ""
              }`}
            >
              <label htmlFor="reg-dependency">Dependencia</label>
              <div className="input-wrapper-centered">
                <Building2 size={18} className="input-icon-centered" />
                <select
                  id="reg-dependency"
                  name="dependencyId"
                  value={formData.dependencyId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      dependencyId: Number(e.target.value),
                    }))
                  }
                  onFocus={() => setFocusedField("dependencyId")}
                  onBlur={() => setFocusedField(null)}
                  className="select-centered"
                >
                  {dependencies.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Botón submit */}
          <button
            type="submit"
            className="login-submit-centered"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="spin" />
                Creando cuenta...
              </>
            ) : (
              <>
                Crear Cuenta
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="login-card-footer-centered">
          <p>Sistema de Gestión de Citas — SENA Bienestar</p>
          <p className="footer-year">© 2026 SENA — Servicio Nacional de Aprendizaje</p>
        </div>
      </div>
    </div>
  );
}
