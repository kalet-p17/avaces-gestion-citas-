import { useState, useCallback } from 'react';
import {DashboardRepository} from '../api/dashboard.repository';
import {toast} from 'sonner';
import { startOfMonth, endOfMonth, format } from 'date-fns';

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

            //Transformar a formato plano para exel 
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

             //crear CSV
             const headers = Object.keys(flatData[0]);
             const csv = [
                headers.join(','),
                ...flatData.map((row) =>
                    headers.map((h) => `"${row[h] || ''}"`).join(','),
                ),
             ].join('\n');

                //descargar
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `reporte_bienestar_${format(new Date(), 'yyyyMMdd')}.csv`;
                link.click();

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