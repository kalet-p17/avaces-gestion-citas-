import { Link } from "react-router-dom";
import { useAuth } from "../../providers/useAuth";
import { Home } from "lucide-react";

export default function NotFound() {
  const { isAdmin, isCoordination, isProfessional } = useAuth();

  const getHome = () => {
    if (isAdmin()) return "/admin";
    if (isCoordination()) return "/coordination";
    if (isProfessional()) return "/professional";
    return "/dashboard";
  };

  return (
    <div className="not-found-page">
      <h1>404</h1>
      <p>Página no encontrada</p>
      <Link to={getHome()} className="btn-primary">
        <Home size={18} />
        Volver al inicio
      </Link>
    </div>
  );
}
