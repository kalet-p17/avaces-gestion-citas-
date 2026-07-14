import { useState, useCallback } from "react";
import { ClinicalRepository } from "../api/clinical.repository";
import { toast } from "sonner";
import { useAuth } from "../../../providers/useAuth";

export function useClinical() {
  const [records, setRecords] = useState([]);
  const [apprentices, setApprentices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { user, profile } = useAuth();

  const fetchRecords = useCallback(async (apprenticeId = null) => {
    setLoading(true);
    setError(null);
    try {
      const data = await ClinicalRepository.fetchRecords(apprenticeId);
      setRecords(data);
      return data;
    } catch (err) {
      setError(err.message);
      toast.error("Error cargando historial");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchApprentices = useCallback(async () => {
    try {
      const data = await ClinicalRepository.fetchApprentices();
      setApprentices(data);
      return data;
    } catch (err) {
      console.error(err);
      return [];
    }
  }, []);

  const createRecord = async (formData) => {
    try {
      const newRecord = await ClinicalRepository.createRecord({
        ...formData,
        professional_id: user.id,
        dependency_id: profile?.dependency_id,
      });
      setRecords((prev) => [newRecord, ...prev]);
      toast.success("Registro clínico creado correctamente");
      return { success: true, data: newRecord };
    } catch (err) {
      toast.error("Error creando registro");
      return { success: false, error: err.message };
    }
  };

  const updateRecord = async (id, updates) => {
    try {
      const updated = await ClinicalRepository.updateRecord(id, updates);
      setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      toast.success("Registro actualizado correctamente");
      return { success: true, data: updated };
    } catch (err) {
      toast.error("Error actualizando registro");
      return { success: false, error: err.message };
    }
  };

  const deleteRecord = async (id) => {
    try {
      await ClinicalRepository.deleteRecord(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      toast.success("Registro eliminado correctamente");
      return { success: true };
    } catch (err) {
      toast.error("Error eliminando registro");
      return { success: false, error: err.message };
    }
  };

  return {
    records,
    apprentices,
    loading,
    error,
    fetchRecords,
    fetchApprentices,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}
