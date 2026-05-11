import { useState, useCallback } from 'react';
import {DashboardRepository} from '../api/dashboard.repository';
import {toast} from 'sonner';
import { startofMonth, endOfMonth, format } from 'date-fns';

export function useDashboard() {
    const [kpis, setKpis] = useState(null);
    const [byDependency, setByDependency] = useState([]);
    const [monthlyTrends, setMonthlyTrends] = useState([]);
    const [professionals, setProfessionals] = useState([]);
    const [loading, setLoading] = useState(false);

    const dateRange = {
        from: format (startofMonth(new Date()), 'yyyy-MM-dd'),
        to: format (endOfMonth(new Date()), 'yyyy-MM-dd'),
    };

    const fetchAllmetrics = useCallback(async  (customRange = null) => {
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
         setMonthlyTrends(trendData);
         setProfessionals(profData);
        } catch (error) {
            toast.error('Error cargar metricas');
            console.error(err);
        } finally {
            setLoading(false);
        }
    },[]);
    const exportTocsv = async (range = null) {
        try {
            const data = await DashboardRepository.getRawDataForExport(
                range || dateRange
            );

            //Transformar a formato plano para exel 
            const flatData = data.map((item) => ({
                ID: ROW.id,
                fecha_Cita: ROW.scheduled_date,
                Hora: ROW.scheduled_time,
                Dependencia: ROW.dependencies?.name,
                Aprendiz: ROW.apprentices?.full_name,
                    Documento: ROW.Aprendiz?.Aprendiz.document_number,
                Profesional: ROW.professional?.full_name || 'Sin asignar',
                Estado: ROW.status,
                Motivo: ROW.reason,
                Notas: ROW.notes,
                Fecha_Creacion: ROW.created_at,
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
            } catch (error) {
                toast.error('Error exportar datos');                
            }
        };

    return {
        kpis,
        byDependency,
        monthlyTrends,
        professionals,
        loading,
        fetchAllmetrics,
        exportTocsv,
    };

    }