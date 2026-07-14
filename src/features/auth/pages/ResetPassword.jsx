import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../../lib/supabase";
import { Heart, Lock, ArrowLeft, CheckCircle, Loader2 } from "lucide-react";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    setStatus("sending");

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;
      setStatus("success");

      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      setError(err.message || "Error actualizando contraseña");
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-brand">
            <Heart size={32} className="auth-brand-icon" />
            <h1>SENA Bienestar</h1>
          </div>

          <div className="auth-success-box">
            <CheckCircle size={48} className="auth-success-icon" />
            <h2>Contraseña actualizada</h2>
            <p>
              Tu contraseña ha sido cambiada exitosamente. Serás redirigido al
              inicio de sesión en unos segundos.
            </p>
          </div>

          <Link to="/login" className="btn-primary">
            <ArrowLeft size={18} />
            Ir al inicio de sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <Heart size={32} className="auth-brand-icon" />
          <h1>SENA Bienestar</h1>
        </div>
        <p className="auth-subtitle">Nueva contraseña</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="new-password">
              <Lock size={14} /> Nueva contraseña
            </label>
            <input
              id="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="confirm-password">
              <Lock size={14} /> Confirmar contraseña
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite tu contraseña"
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={status === "sending"}
          >
            {status === "sending" ? (
              <>
                <Loader2 size={18} className="spin" />
                Actualizando...
              </>
            ) : (
              <>
                <Lock size={18} />
                Cambiar contraseña
              </>
            )}
          </button>
        </form>

        <Link to="/login" className="btn-secondary auth-register-btn">
          <ArrowLeft size={16} />
          Volver al inicio de sesión
        </Link>
      </div>
    </div>
  );
}
