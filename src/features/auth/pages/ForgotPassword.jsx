import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../../lib/supabase";
import { Heart, Mail, ArrowLeft, CheckCircle, Loader2 } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    setError("");

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/login`,
        },
      );

      if (resetError) throw resetError;
      setStatus("sent");
    } catch (err) {
      setError(err.message || "Error enviando correo de recuperación");
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-brand">
            <Heart size={32} className="auth-brand-icon" />
            <h1>SENA Bienestar</h1>
          </div>

          <div className="auth-success-box">
            <CheckCircle size={48} className="auth-success-icon" />
            <h2>Correo enviado</h2>
            <p>
              Hemos enviado un enlace de recuperación a <strong>{email}</strong>.
              Revisa tu bandeja de entrada y sigue las instrucciones.
            </p>
            <p className="auth-hint">
              Si no recibes el correo, revisa tu carpeta de spam o intenta
              nuevamente.
            </p>
          </div>

          <Link to="/login" className="btn-primary">
            <ArrowLeft size={18} />
            Volver al inicio de sesión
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
        <p className="auth-subtitle">Recuperar contraseña</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="reset-email">
              <Mail size={14} /> Correo electrónico
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu.email@soy.sena.edu.co"
              required
              autoFocus
            />
          </div>

          <p className="auth-hint">
            Ingresa tu correo electrónico y te enviaremos un enlace para
            restablecer tu contraseña.
          </p>

          <button
            type="submit"
            className="btn-primary"
            disabled={status === "sending"}
          >
            {status === "sending" ? (
              <>
                <Loader2 size={18} className="spin" />
                Enviando...
              </>
            ) : (
              <>
                <Mail size={18} />
                Enviar enlace de recuperación
              </>
            )}
          </button>
        </form>

        <div className="auth-divider">
          <span>¿Recordaste tu contraseña?</span>
        </div>

        <Link to="/login" className="btn-secondary auth-register-btn">
          <ArrowLeft size={16} />
          Volver al inicio de sesión
        </Link>
      </div>
    </div>
  );
}
