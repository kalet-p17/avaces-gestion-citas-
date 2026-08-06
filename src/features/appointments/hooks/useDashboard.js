import { useState, useCallback } from 'react';
import {DashboardRepository} from '../api/dashboard.repository';
import {toast} from 'sonner';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { exportToCSV as exportCSV } from '../../../shared/utils/exportUtils';

export function useDashboard() {
    const [kpis, setKpis] = useState(null);
    const [byDependency, setByDependency] = useState([]);
    const [monthlyTrend, setMonthlyTrend] = useState([]);
    const [professionals, setProfessionals] = useState([]);
    const [loading, setLoading] = useState(false);

    const dateRange = {
        from: format (startOfMonth(new Date()), 'yyyy-MM-dd'),
        to: format (endOfMonth(new Date()), 'yyyy-MM-dd'),
    };

    const fetchAllMetrics = useCallback(async  (customRange = null) => {
        setLoading(true);
        const range = customRange || dateRange;

        try {
         const [kpiData, depData, trendData, profData] = await Promise.all([
            DashboardRepository.getKPIs(range),
            DashboardRepository.getAppointmentsByDependency(range),
            DashboardRepository.getMonthlyTrends(new Date().getFullYear()),
            DashboardRepository.getTopProfessionals(range)
         ]);
         
         setKpis(kpiData[0]); //la funcion retorna array con un solo objeto
         setByDependency(depData);
         setMonthlyTrend(trendData);
         setProfessionals(profData);
            } catch (err) {
                toast.error('Error cargar metricas');
                console.error(err);
        } finally {
            setLoading(false);
        }
    },[]); // eslint-disable-line react-hooks/exhaustive-deps
    const exportToCSV = async (range = null) => {
        try {
            const data = await DashboardRepository.getRawDataForExport(
                range || dateRange
            );

            //Transformar a formato plano para excel
            const flatData = data.map((item) => ({
                ID: item.id,
                fecha_Cita: item.scheduled_date,
                Hora: item.scheduled_time,
                Dependencia: item.dependencies?.name,
                Aprendiz: item.aprendiz?.full_name,
                Documento: item.aprendiz?.document_number,
                Profesional: item.professional?.full_name || 'Sin asignar',
                Estado: item.status,
                Motivo: item.reason,
                Notas: item.notes,
                Fecha_Creacion: item.created_at,
            }));

            // Usar exportUtils para generar CSV
            exportCSV(flatData, 'reporte_bienestar');

            toast.success('Reporte descargado');
        } catch {
            toast.error('Error exportar datos');
        }
    };

    return {
        kpis,
        byDependency,
        monthlyTrend,
        professionals,
        loading,
        fetchAllMetrics,
        exportToCSV,
    };

    }