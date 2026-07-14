import { useState, useEffect } from "react";
import { useCalendar } from "../hooks/useCalendar";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  MapPin,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
} from "date-fns";
import { es } from "date-fns/locale";
import { APPOINTMENT_STATUS_LABELS, APPOINTMENT_STATUS_COLORS } from "../../../shared/utils/constants";

export default function CalendarView() {
  const { appointments, loading, fetchAppointments, getAppointmentsForDate } = useCalendar();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month");
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    fetchAppointments(currentDate, view);
  }, [currentDate, view, fetchAppointments]);

  const renderMonthView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = [];
    let day = calStart;

    while (day <= calEnd) {
      const dayAppointments = getAppointmentsForDate(day);
      const isCurrentMonth = isSameMonth(day, currentDate);
      const isSelected = selectedDate && isSameDay(day, selectedDate);

      days.push(
        <div
          key={day.toISOString()}
          className={`calendar-day ${!isCurrentMonth ? "other-month" : ""} ${isToday(day) ? "today" : ""} ${isSelected ? "selected" : ""}`}
          onClick={() => setSelectedDate(day)}
        >
          <span className="day-number">{format(day, "d")}</span>
          <div className="day-appointments">
            {dayAppointments.slice(0, 3).map((apt) => (
              <div
                key={apt.id}
                className="day-apt-dot"
                style={{ backgroundColor: APPOINTMENT_STATUS_COLORS[apt.status] }}
                title={`${apt.profiles?.full_name} - ${APPOINTMENT_STATUS_LABELS[apt.status]}`}
              />
            ))}
            {dayAppointments.length > 3 && (
              <span className="day-apt-more">+{dayAppointments.length - 3}</span>
            )}
          </div>
        </div>,
      );
      day = addDays(day, 1);
    }

    return days;
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const hours = Array.from({ length: 10 }, (_, i) => i + 8);

    return (
      <div className="week-grid">
        <div className="week-header">
          <div className="week-time-col"></div>
          {Array.from({ length: 7 }, (_, i) => {
            const day = addDays(weekStart, i);
            return (
              <div
                key={i}
                className={`week-day-header ${isToday(day) ? "today" : ""}`}
              >
                <span className="day-name">{format(day, "EEE", { locale: es })}</span>
                <span className="day-num">{format(day, "d")}</span>
              </div>
            );
          })}
        </div>

        {hours.map((hour) => (
          <div key={hour} className="week-row">
            <div className="week-time-col">
              {`${hour.toString().padStart(2, "0")}:00`}
            </div>
            {Array.from({ length: 7 }, (_, i) => {
              const day = addDays(weekStart, i);
              const dayStr = format(day, "yyyy-MM-dd");
              const apt = appointments.find(
                (a) =>
                  a.scheduled_date === dayStr &&
                  a.scheduled_time?.startsWith(hour.toString().padStart(2, "0")),
              );

              return (
                <div key={i} className="week-cell">
                  {apt && (
                    <div
                      className="week-apt"
                      style={{
                        backgroundColor: `${APPOINTMENT_STATUS_COLORS[apt.status]}20`,
                        borderLeftColor: APPOINTMENT_STATUS_COLORS[apt.status],
                      }}
                    >
                      <span className="week-apt-time">{apt.scheduled_time?.slice(0, 5)}</span>
                      <span className="week-apt-name">{apt.profiles?.full_name}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  const renderDayView = () => {
    const dayAppointments = getAppointmentsForDate(currentDate);
    const hours = Array.from({ length: 10 }, (_, i) => i + 8);

    return (
      <div className="day-view">
        <div className="day-header">
          <h3>{format(currentDate, "EEEE d 'de' MMMM", { locale: es })}</h3>
          <span className="day-count">{dayAppointments.length} citas</span>
        </div>

        <div className="day-timeline">
          {hours.map((hour) => {
            const hourAppts = dayAppointments.filter((a) =>
              a.scheduled_time?.startsWith(hour.toString().padStart(2, "0")),
            );

            return (
              <div key={hour} className="day-hour-row">
                <div className="day-hour-label">
                  {`${hour.toString().padStart(2, "0")}:00`}
                </div>
                <div className="day-hour-content">
                  {hourAppts.map((apt) => (
                    <div
                      key={apt.id}
                      className="day-apt-card"
                      style={{ borderLeftColor: APPOINTMENT_STATUS_COLORS[apt.status] }}
                    >
                      <div className="day-apt-header">
                        <span className="day-apt-time">
                          <Clock size={14} /> {apt.scheduled_time?.slice(0, 5)}
                        </span>
                        <span
                          className="day-apt-status"
                          style={{ color: APPOINTMENT_STATUS_COLORS[apt.status] }}
                        >
                          {APPOINTMENT_STATUS_LABELS[apt.status]}
                        </span>
                      </div>
                      <div className="day-apt-info">
                        <span>
                          <User size={14} /> {apt.profiles?.full_name}
                        </span>
                        <span>{apt.reason}</span>
                      </div>
                      <div className="day-apt-dep">
                        <MapPin size={14} /> {apt.dependencies?.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const navigate = (direction) => {
    if (view === "month") {
      setCurrentDate(direction === "next" ? addMonths(currentDate, 1) : subMonths(currentDate, 1));
    } else if (view === "week") {
      setCurrentDate(direction === "next" ? addDays(currentDate, 7) : addDays(currentDate, -7));
    } else {
      setCurrentDate(direction === "next" ? addDays(currentDate, 1) : addDays(currentDate, -1));
    }
  };

  return (
    <div className="calendar-page">
      <header className="dashboard-header">
        <div>
          <h1>Calendario de Citas</h1>
          <p>{format(currentDate, "MMMM yyyy", { locale: es })}</p>
        </div>

        <div className="header-actions">
          <div className="calendar-nav">
            <button className="btn-secondary" onClick={() => navigate("prev")}>
              <ChevronLeft size={18} />
            </button>
            <button className="btn-secondary" onClick={() => setCurrentDate(new Date())}>
              Hoy
            </button>
            <button className="btn-secondary" onClick={() => navigate("next")}>
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="view-toggle">
            {["month", "week", "day"].map((v) => (
              <button
                key={v}
                className={`btn-secondary ${view === v ? "active" : ""}`}
                onClick={() => setView(v)}
              >
                {v === "month" ? "Mes" : v === "week" ? "Semana" : "Día"}
              </button>
            ))}
          </div>
        </div>
      </header>

      {loading && <p className="loading-text">Cargando citas...</p>}

      {view === "month" && (
        <div className="calendar-month">
          <div className="calendar-weekdays">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <div key={d} className="weekday-header">{d}</div>
            ))}
          </div>
          <div className="calendar-grid">{renderMonthView()}</div>
        </div>
      )}

      {view === "week" && <div className="calendar-week">{renderWeekView()}</div>}

      {view === "day" && <div className="calendar-day-view">{renderDayView()}</div>}

      {selectedDate && view === "month" && (
        <div className="day-detail-panel">
          <h3>{format(selectedDate, "EEEE d 'de' MMMM", { locale: es })}</h3>
          {getAppointmentsForDate(selectedDate).length === 0 ? (
            <p className="empty-text">Sin citas este día</p>
          ) : (
            getAppointmentsForDate(selectedDate).map((apt) => (
              <div
                key={apt.id}
                className="day-detail-apt"
                style={{ borderLeftColor: APPOINTMENT_STATUS_COLORS[apt.status] }}
              >
                <span className="detail-time">{apt.scheduled_time?.slice(0, 5)}</span>
                <div className="detail-info">
                  <span className="detail-name">{apt.profiles?.full_name}</span>
                  <span className="detail-reason">{apt.reason}</span>
                </div>
                <span
                  className="detail-status"
                  style={{ color: APPOINTMENT_STATUS_COLORS[apt.status] }}
                >
                  {APPOINTMENT_STATUS_LABELS[apt.status]}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
