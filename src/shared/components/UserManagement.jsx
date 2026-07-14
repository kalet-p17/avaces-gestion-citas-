import { useEffect, useState } from "react";
import { useAdmin } from "../hooks/useAdmin";
import { CreateUserModal } from "./CreateUserModal";
import { ROLES_LIST, DEPENDENCIES_LIST, ROLE_IDS, DEPENDENCY_IDS } from "../utils/constants";
import {
  Search,
  UserPlus,
  MoreVertical,
  CheckCircle,
  XCircle,
  X,
  Save,
} from "lucide-react";

export function UserManagement() {
  const {
    users,
    pagination,
    loading,
    fetchUsers,
    updateUserRole,
  } = useAdmin();

  const [filters, setFilters] = useState({
    search: "",
    role: "",
    page: 1,
  });

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ roleId: ROLE_IDS.APRENDIZ, dependencyId: DEPENDENCY_IDS.GENERAL });
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchUsers(filters);
  }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleUserStatus = (user) => {
    updateUserRole(user.id, {
      roleId: user.role_id,
      dependencyId: user.dependency_id,
      isActive: !user.is_active,
    });
  };

  const handleEditClick = (user) => {
    setEditingUser(user);
    setEditForm({ roleId: user.role_id, dependencyId: user.dependency_id || DEPENDENCY_IDS.GENERAL });
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    await updateUserRole(editingUser.id, {
      roleId: editForm.roleId,
      dependencyId: editForm.dependencyId,
      isActive: editingUser.is_active,
    });
    setEditingUser(null);
  };

  return (
    <div className="admin-section">
      {/* HEADER */}
      <header className="section-header">
        <h2>Gestión de usuarios</h2>

        <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
          <UserPlus size={18} />
          Nuevo Usuario
        </button>
      </header>

      {/* FILTROS */}
      <div className="filters-bar">
        <div className="search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Buscar por nombre o documento..."
            value={filters.search}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                search: e.target.value,
                page: 1,
              }))
            }
          />
        </div>

        <select
          value={filters.role}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              role: e.target.value,
              page: 1,
            }))
          }
        >
          <option value="">Todos los roles</option>

          {ROLES_LIST.map((r) => (
            <option key={r.id} value={r.name}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* TABLA */}
      <table className="admin-table">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Dependencia</th>
            <th>Estado</th>
            <th>Última actualización</th>
            <th>Acción</th>
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan="6">Cargando...</td>
            </tr>
          ) : users.length > 0 ? (
            users.map((u) => (
              <tr
                key={u.id}
                className={!u.is_active ? "inactive" : ""}
              >
                <td data-label="Usuario">
                  <div className="user-cell">
                    <div className="avatar">
                      {u.full_name?.[0]}
                    </div>

                    <div>
                      <div className="name">{u.full_name}</div>

                      <div className="email">
                        {u.email || u.document_number}
                      </div>
                    </div>
                  </div>
                </td>
                <td data-label="Rol">
                  <span
                    className={`role-badge ${u.roles?.name?.toLowerCase()}`}
                  >
                    {u.roles?.name}
                  </span>
                </td>
                <td data-label="Dependencia">
                  {u.dependencies?.name || "Sin dependencia"}
                </td>

                <td data-label="Estado">
                  <button
                    onClick={() => toggleUserStatus(u)}
                    className={`status-toggle ${
                      u.is_active ? "active" : "inactive"
                    }`}
                  >
                    {u.is_active ? (
                      <CheckCircle size={16} />
                    ) : (
                      <XCircle size={16} />
                    )}

                    {u.is_active ? "Activo" : "Inactivo"}
                  </button>
                </td>

                <td data-label="Actualización">
                  {new Date(u.updated_at).toLocaleDateString()}
                </td>

                <td data-label="Acción">
                  <button
                    className="btn-icon"
                    onClick={() => handleEditClick(u)}
                  >
                    <MoreVertical size={18} />
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="6">No hay usuarios</td>
            </tr>
          )}
        </tbody>
      </table>

 
      <div className="pagination">
        <span>
          Total: {pagination?.total || 0} usuarios
        </span>

        <div className="page-controls">
          {Array.from(
            { length: pagination?.totalPages || 1 },
            (_, i) => (
              <button
                key={i + 1}
                className={
                  pagination?.page === i + 1 ? "active" : ""
                }
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    page: i + 1,
                  }))
                }
              >
                {i + 1}
              </button>
            )
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreateUserModal onClose={() => setShowCreateModal(false)} />
      )}

      {/* MODAL: Editar Usuario */}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Editar Usuario</h2>
              <button className="btn-secondary" onClick={() => setEditingUser(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-form">
              <div className="user-info-edit">
                <div className="avatar" style={{ width: 48, height: 48, fontSize: 20 }}>
                  {editingUser.full_name?.[0]}
                </div>
                <div>
                  <strong>{editingUser.full_name}</strong>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                    {editingUser.email || editingUser.document_number}
                  </p>
                </div>
              </div>

              <div className="field">
                <label>Rol</label>
                <select
                  value={editForm.roleId}
                  onChange={(e) => setEditForm((f) => ({ ...f, roleId: parseInt(e.target.value) }))}
                >
                  {ROLES_LIST.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Dependencia</label>
                <select
                  value={editForm.dependencyId}
                  onChange={(e) => setEditForm((f) => ({ ...f, dependencyId: parseInt(e.target.value) }))}
                >
                  {DEPENDENCIES_LIST.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button className="btn-secondary" onClick={() => setEditingUser(null)}>
                  Cancelar
                </button>
                <button className="btn-primary" onClick={handleSaveEdit}>
                  <Save size={18} />
                  Guardar cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}