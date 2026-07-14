import { useState, useCallback } from "react";
import { InstructorRepository } from "../api/instructor.repository";
import { toast } from "sonner";
import { useAuth } from "../../../providers/useAuth";

export function useInstructor() {
  const { user } = useAuth();
  const [apprentices, setApprentices] = useState([]);
  const [selectedApprentice, setSelectedApprentice] = useState(null);
  const [novelties, setNovelties] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const searchApprentices = useCallback(async (search = "") => {
    setLoading(true);
    try {
      const data = await InstructorRepository.searchApprentices(search);
      setApprentices(data);
    } catch (err) {
      toast.error("Error buscando aprendices");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadApprenticeDetail = useCallback(async (userId) => {
    setLoading(true);
    try {
      const detail = await InstructorRepository.getApprenticeDetail(userId);
      setSelectedApprentice(detail);
      return detail;
    } catch (err) {
      toast.error("Error cargando detalle del aprendiz");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createNovelty = useCallback(
    async (noveltyData) => {
      try {
        const novelty = await InstructorRepository.createNovelty({
          ...noveltyData,
          instructorId: user.id,
        });
        setNovelties((prev) => [novelty, ...prev]);
        toast.success("Novedad registrada correctamente");
        return { success: true };
      } catch (err) {
        toast.error("Error registrando novedad");
        return { success: false, error: err.message };
      }
    },
    [user],
  );

  const fetchStats = useCallback(async () => {
    try {
      const data = await InstructorRepository.getInstructorStats(user.id);
      setStats(data);
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  }, [user]);

  const fetchNovelties = useCallback(
    async (filters = {}) => {
      try {
        const data = await InstructorRepository.getNovelties(user.id, filters);
        setNovelties(data);
      } catch (err) {
        console.error("Error fetching novelties:", err);
      }
    },
    [user],
  );

  const clearSelectedApprentice = useCallback(() => {
    setSelectedApprentice(null);
  }, []);

  return {
    apprentices,
    selectedApprentice,
    novelties,
    stats,
    loading,
    searchApprentices,
    loadApprenticeDetail,
    clearSelectedApprentice,
    createNovelty,
    fetchStats,
    fetchNovelties,
  };
}
