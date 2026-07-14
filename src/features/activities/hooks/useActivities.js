import { useState, useCallback } from "react";
import { ActivityRepository } from "../api/activities.repository";
import { toast } from "sonner";

export function useActivities() {
  const [activities, setActivities] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchActivities = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const result = await ActivityRepository.getActivities(filters);
      setActivities(result.activities);
      setPagination({
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
      });
    } catch (err) {
      console.error(err);
      toast.error("Error cargando actividades");
    } finally {
      setLoading(false);
    }
  }, []);

  const createActivity = useCallback(async (activityData) => {
    try {
      const newActivity = await ActivityRepository.create(activityData);
      setActivities((prev) => [newActivity, ...prev]);
      toast.success("Actividad creada correctamente");
      return { success: true, data: newActivity };
    } catch (err) {
      toast.error("Error creando actividad");
      return { success: false, error: err.message };
    }
  }, []);

  const updateActivity = useCallback(async (id, updates) => {
    try {
      const updated = await ActivityRepository.update(id, updates);
      setActivities((prev) =>
        prev.map((a) => (a.id === id ? updated : a)),
      );
      toast.success("Actividad actualizada");
      return { success: true };
    } catch (err) {
      toast.error("Error actualizando actividad");
      return { success: false, error: err.message };
    }
  }, []);

  const enrollInActivity = useCallback(async (activityId, userId) => {
    try {
      await ActivityRepository.enroll(activityId, userId);
      setActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? { ...a, current_participants: (a.current_participants || 0) + 1 }
            : a,
        ),
      );
      toast.success("Inscripción exitosa");
      return { success: true };
    } catch (err) {
      if (err.message?.includes("duplicate")) {
        toast.error("Ya estás inscrito en esta actividad");
      } else {
        toast.error("Error en inscripción");
      }
      return { success: false, error: err.message };
    }
  }, []);

  const fetchUserEnrollments = useCallback(async (userId) => {
    try {
      const data = await ActivityRepository.getUserEnrollments(userId);
      setEnrollments(data);
    } catch (err) {
      console.error("Error fetching enrollments:", err);
    }
  }, []);

  const cancelEnrollment = useCallback(async (activityId, userId) => {
    try {
      await ActivityRepository.cancelEnrollment(activityId, userId);
      setEnrollments((prev) => prev.filter((e) => e.activity_id !== activityId));
      toast.success("Inscripción cancelada");
      return { success: true };
    } catch (err) {
      toast.error("Error cancelando inscripción");
      return { success: false, error: err.message };
    }
  }, []);

  return {
    activities,
    enrollments,
    pagination,
    loading,
    fetchActivities,
    createActivity,
    updateActivity,
    enrollInActivity,
    fetchUserEnrollments,
    cancelEnrollment,
  };
}
