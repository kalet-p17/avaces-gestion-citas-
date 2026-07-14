import { useState, useCallback } from "react";
import { PQRSRepository } from "../api/pqrs.repository";
import { useAuth } from "../../../providers/useAuth";
import { toast } from "sonner";

export function usePQRS() {
  const [pqrsList, setPqrsList] = useState([]);
  const [selectedPQRS, setSelectedPQRS] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const { user, isAprendiz } = useAuth();

  const fetchPQRS = useCallback(
    async (filters = {}) => {
      setLoading(true);
      try {
        const queryFilters = isAprendiz()
          ? { userId: user.id, ...filters }
          : filters;
        const data = await PQRSRepository.getAll(queryFilters);
        setPqrsList(data);
        return data;
      } catch {
        toast.error("Error cargando PQRS");
        return [];
      } finally {
        setLoading(false);
      }
    },
    [user, isAprendiz],
  );

  const fetchPQRSById = useCallback(async (id) => {
    try {
      const data = await PQRSRepository.getById(id);
      setSelectedPQRS(data);
      return data;
    } catch {
      toast.error("Error cargando detalle");
      return null;
    }
  }, []);

  const createPQRS = useCallback(
    async (pqrsData) => {
      try {
        const newPQRS = await PQRSRepository.create({
          ...pqrsData,
          user_id: user.id,
        });
        setPqrsList((prev) => [newPQRS, ...prev]);
        toast.success("PQRS creada correctamente");
        return { success: true, data: newPQRS };
      } catch (err) {
        toast.error("Error creando PQRS");
        return { success: false, error: err.message };
      }
    },
    [user],
  );

  const reviewPQRS = useCallback(
    async (id, status, resolutionNotes) => {
      try {
        const updated = await PQRSRepository.review(id, user.id, status, resolutionNotes);
        setPqrsList((prev) =>
          prev.map((p) => (p.id === id ? updated : p)),
        );
        setSelectedPQRS(updated);
        toast.success(
          status === "resolved"
            ? "PQRS marcada como resuelta"
            : status === "closed"
              ? "PQRS cerrada"
              : "PQRS actualizada",
        );
        return { success: true };
      } catch (err) {
        toast.error("Error actualizando PQRS");
        return { success: false, error: err.message };
      }
    },
    [user],
  );

  const fetchStats = useCallback(async () => {
    try {
      const data = await PQRSRepository.getStats();
      setStats(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  return {
    pqrsList,
    selectedPQRS,
    stats,
    loading,
    fetchPQRS,
    fetchPQRSById,
    createPQRS,
    reviewPQRS,
    fetchStats,
    setSelectedPQRS,
  };
}
