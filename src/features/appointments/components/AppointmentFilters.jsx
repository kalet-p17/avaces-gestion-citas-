import { useState, useEffect } from "react";
import { Search, X, Filter } from "lucide-react";
import { APPOINTMENT_STATUS_LABELS } from "../../../shared/utils/constants";
import { supabase } from "../../../lib/supabase";

export function AppointmentFilters({ onFilter, onSearch }) {
  const [dependencies, setDependencies] = useState([]);
  const [filters, setFilters] = useState({
    status: "",
    dependencyId: "",
    dateFrom: "",
    dateTo: "",
    search: "",
  });

  useEffect(() => {
    async function loadDependencies() {
      const { data } = await supabase.from("dependencies").select("*");
      if (data) setDependencies(data);
    }
    loadDependencies();
  }, []);

  const handleChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);

    const cleanFilters = {};
    if (newFilters.status) cleanFilters.status = newFilters.status;
    if (newFilters.dependencyId)
      cleanFilters.dependencyId = Number(newFilters.dependencyId);
    if (newFilters.dateFrom) cleanFilters.dateFrom = newFilters.dateFrom;
    if (newFilters.dateTo) cleanFilters.dateTo = newFilters.dateTo;

    onFilter(cleanFilters);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch(filters.search);
  };

  const clearFilters = () => {
    const empty = {
      status: "",
      dependencyId: "",
      dateFrom: "",
      dateTo: "",
      search: "",
    };
    setFilters(empty);
    onFilter({});
    onSearch("");
  };

  const hasActiveFilters =
    filters.status ||
    filters.dependencyId ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.search;

  return (
    <div className="appointment-filters">
      <form onSubmit={handleSearch} className="search-input">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          placeholder="Buscar por motivo..."
          value={filters.search}
          onChange={(e) => handleChange("search", e.target.value)}
        />
        {filters.search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => handleChange("search", "")}
          >
            <X size={14} />
          </button>
        )}
      </form>

      <div className="filters-row">
        <div className="filter-group">
          <Filter size={14} />
          <select
            value={filters.status}
            onChange={(e) => handleChange("status", e.target.value)}
          >
            <option value="">Todos los estados</option>
            {Object.entries(APPOINTMENT_STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            value={filters.dependencyId}
            onChange={(e) => handleChange("dependencyId", e.target.value)}
          >
            <option value="">Todas las dependencias</option>
            {dependencies.map((dep) => (
              <option key={dep.id} value={dep.id}>
                {dep.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleChange("dateFrom", e.target.value)}
            placeholder="Desde"
          />
        </div>

        <div className="filter-group">
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleChange("dateTo", e.target.value)}
            placeholder="Hasta"
          />
        </div>

        {hasActiveFilters && (
          <button onClick={clearFilters} className="btn-ghost btn-sm">
            <X size={14} />
            Limpiar
          </button>
        )}
      </div>
    </div>
  );
}
