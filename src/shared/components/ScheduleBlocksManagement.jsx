import { useEffect, useState, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/useAuth";
import { Plus, Trash2, Clock } from "lucide-react";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DAY_VALUES = [0, 1, 2, 3, 4, 5];

export function ScheduleBlocksManagement() {
  const { user } = useAuth();
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ day_of_week: 0, start_time: "08:00", end_time: "09:00" });
  const [error, setError] = useState("");

  const fetchBlocks = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("schedule_blocks")
      .select("*")
      .eq("professional_id", user.id)
      .order("day_of_week");
    setBlocks(data || []);
    setLoading(false);
  }, [user.id]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchBlocks();
  }, [fetchBlocks]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");

    if (form.start_time >= form.end_time) {
      setError("La hora de inicio debe ser menor que la hora de fin");
      return;
    }

    const { error: err } = await supabase.from("schedule_blocks").insert({
      professional_id: user.id,
      day_of_week: form.day_of_week,
      start_time: form.start_time,
      end_time: form.end_time,
      is_active: true,
    });

    if (err) {
      setError(err.message);
      return;
    }

    setShowForm(false);
    setForm({ day_of_week: 0, start_time: "08:00", end_time: "09:00" });
    fetchBlocks();
  };

  const handleDelete = async (id) => {
    await supabase.from("schedule_blocks").delete().eq("id", id);
    fetchBlocks();
  };

  const groupedBlocks = DAY_VALUES.reduce((acc, day, i) => {
    acc[day] = { label: DAYS[i], blocks: blocks.filter((b) => b.day_of_week === day) };
    return acc;
  }, {});

  return (
    <div className="admin-section">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2>Mi Horario Disponible</h2>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Bloque de tiempo
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Agregar bloque de tiempo</h3>
            {error && <p className="error-text">{error}</p>}
            <form onSubmit={handleAdd} className="modal-form">
              <label>Día</label>
              <select
                value={form.day_of_week}
                onChange={(e) => setForm({ ...form, day_of_week: parseInt(e.target.value) })}
              >
                {DAY_VALUES.map((d, i) => (
                  <option key={d} value={d}>{DAYS[i]}</option>
                ))}
              </select>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  <label>Hora inicio</label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Hora fin</label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
                <button type="submit" className="btn-primary">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p>Cargando horarios...</p>
      ) : blocks.length === 0 ? (
        <div className="empty-state">
          <Clock size={48} />
          <p>No tienes bloques de tiempo configurados</p>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
            Agrega bloques para que los aprendices puedan agendar citas contigo
          </p>
        </div>
      ) : (
        <div className="schedule-grid">
          {DAY_VALUES.map((day) => (
            <div key={day} className="schedule-day">
              <h4 className="schedule-day-title">{groupedBlocks[day].label}</h4>
              {groupedBlocks[day].blocks.length === 0 ? (
                <p className="empty-text" style={{ fontSize: "0.8rem" }}>Sin bloques</p>
              ) : (
                groupedBlocks[day].blocks.map((block) => (
                  <div key={block.id} className="schedule-block">
                    <span className="schedule-time">
                      {block.start_time?.slice(0, 5)} - {block.end_time?.slice(0, 5)}
                    </span>
                    <button
                      className="btn-icon"
                      onClick={() => handleDelete(block.id)}
                      title="Eliminar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
