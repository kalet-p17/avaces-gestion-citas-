import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, X, Save, Building } from "lucide-react";

const COLORS = [
  "#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#22c55e",
  "#ef4444", "#06b6d4", "#84cc16", "#f97316", "#6366f1",
];

export function DependencyManagement() {
  const [dependencies, setDependencies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", color: "#39a900" });

  useEffect(() => {
    fetchDependencies();
  }, []);

  const fetchDependencies = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("dependencies")
        .select("*")
        .order("name");
      if (error) throw error;
      setDependencies(data || []);
    } catch {
      toast.error("Error cargando dependencias");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("El nombre es obligatorio");
      return;
    }
    const duplicate = dependencies.find(
      (d) => d.name.toLowerCase() === trimmedName.toLowerCase() && d.id !== editing?.id
    );
    if (duplicate) {
      toast.error(`Ya existe una dependencia llamada "${duplicate.name}"`);
      return;
    }
    try {
      if (editing) {
        const { error } = await supabase
          .from("dependencies")
          .update({ name: trimmedName, description: form.description, color: form.color })
          .eq("id", editing.id);
        if (error) throw error;
        toast.success("Dependencia actualizada");
      } else {
        const { error } = await supabase
          .from("dependencies")
          .insert({ name: trimmedName, description: form.description, color: form.color });
        if (error) throw error;
        toast.success("Dependencia creada");
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: "", description: "", color: "#39a900" });
      fetchDependencies();
    } catch (err) {
      toast.error(err.message || "Error guardando dependencia");
    }
  };

  const handleEdit = (dep) => {
    setEditing(dep);
    setForm({ name: dep.name.trim(), description: dep.description || "", color: dep.color || "#39a900" });
    setShowForm(true);
  };

  const handleDelete = async (dep) => {
    if (!confirm(`¿Eliminar la dependencia "${dep.name}"?`)) return;
    try {
      const { error } = await supabase.from("dependencies").delete().eq("id", dep.id);
      if (error) throw error;
      toast.success("Dependencia eliminada");
      fetchDependencies();
    } catch {
      toast.error("Error eliminando dependencia");
    }
  };

  const toggleActive = async (dep) => {
    try {
      const { error } = await supabase
        .from("dependencies")
        .update({ is_active: !dep.is_active })
        .eq("id", dep.id);
      if (error) throw error;
      toast.success(dep.is_active ? "Dependencia desactivada" : "Dependencia activada");
      fetchDependencies();
    } catch {
      toast.error("Error actualizando estado");
    }
  };

  return (
    <div className="admin-section">
      <header className="section-header">
        <h2>Gestión de Dependencias</h2>
        <button
          className="btn-primary"
          onClick={() => { setEditing(null); setForm({ name: "", description: "", color: "#39a900" }); setShowForm(true); }}
        >
          <Plus size={18} />
          Nueva Dependencia
        </button>
      </header>

      {loading ? (
        <p>Cargando dependencias...</p>
      ) : dependencies.length === 0 ? (
        <div className="empty-state">
          <Building size={48} />
          <p>No hay dependencias registradas</p>
        </div>
      ) : (
        <div className="dependencies-grid">
          {dependencies.map((dep) => (
            <div key={dep.id} className={`dependency-card ${!dep.is_active ? "inactive" : ""}`}>
              <div className="dep-color" style={{ backgroundColor: dep.color }} />
              <div className="dep-info">
                <h4>{dep.name}</h4>
                <p>{dep.description || "Sin descripción"}</p>
                <span className={`status-badge ${dep.is_active ? "active" : "cancelled"}`}>
                  {dep.is_active ? "Activa" : "Inactiva"}
                </span>
              </div>
              <div className="dep-actions">
                <button className="btn-icon" onClick={() => toggleActive(dep)} title={dep.is_active ? "Desactivar" : "Activar"}>
                  {dep.is_active ? "🔴" : "🟢"}
                </button>
                <button className="btn-icon" onClick={() => handleEdit(dep)} title="Editar">
                  <Edit2 size={16} />
                </button>
                <button className="btn-icon" onClick={() => handleDelete(dep)} title="Eliminar">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? "Editar Dependencia" : "Nueva Dependencia"}</h2>
              <button className="btn-secondary" onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="field">
                <label>Nombre</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ej: Psicología"
                  required
                />
                {form.name.trim() && dependencies.some(
                  (d) => d.name.toLowerCase() === form.name.trim().toLowerCase() && d.id !== editing?.id
                ) && (
                  <small style={{ color: "#ef4444" }}>Ya existe una dependencia con ese nombre</small>
                )}
              </div>

              <div className="field">
                <label>Descripción</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Descripción de la dependencia"
                  rows={2}
                />
              </div>

              <div className="field">
                <label>Color</label>
                <div className="color-picker">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch ${form.color === c ? "selected" : ""}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setForm((f) => ({ ...f, color: c }))}
                    />
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={18} />
                  {editing ? "Guardar cambios" : "Crear dependencia"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
