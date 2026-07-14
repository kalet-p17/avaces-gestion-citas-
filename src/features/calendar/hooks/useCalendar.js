import { useState, useCallback } from "react";
import { CalendarRepository } from "../api/calendar.repository";
import { useAuth } from "../../../providers/useAuth";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from "date-fns";

export function useCalendar() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { profile, isProfessional } = useAuth();

  const fetchAppointments = useCallback(
    async (currentDate, view = "month") => {
      setLoading(true);
      setError(null);
      try {
        let startDate, endDate;

        if (view === "month") {
          startDate = format(startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }), "yyyy-MM-dd");
          endDate = format(endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 }), "yyyy-MM-dd");
        } else if (view === "week") {
          startDate = format(startOfWeek(currentDate, { weekStartsOn: 1 }), "yyyy-MM-dd");
          endDate = format(endOfWeek(currentDate, { weekStartsOn: 1 }), "yyyy-MM-dd");
        } else {
          startDate = format(currentDate, "yyyy-MM-dd");
          endDate = format(currentDate, "yyyy-MM-dd");
        }

        const params = { startDate, endDate };

        if (isProfessional() && profile?.dependency_id) {
          params.dependencyId = profile.dependency_id;
        }

        const data = await CalendarRepository.fetchAppointments(params);
        setAppointments(data);
        return data;
      } catch (err) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [profile, isProfessional],
  );

  const getAppointmentsForDate = useCallback(
    (date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      return appointments.filter((a) => a.scheduled_date === dateStr);
    },
    [appointments],
  );

  return {
    appointments,
    loading,
    error,
    fetchAppointments,
    getAppointmentsForDate,
  };
}
