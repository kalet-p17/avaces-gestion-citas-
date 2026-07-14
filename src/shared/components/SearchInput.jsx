import { useState } from "react";
import { Search, X } from "lucide-react";

export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar...",
  debounceMs = 300,
  className = "",
}) {
  const [localValue, setLocalValue] = useState(value);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    // Simple debounce using timeout
    clearTimeout(window.__searchTimeout);
    window.__searchTimeout = setTimeout(() => {
      onChange(newValue);
    }, debounceMs);
  };

  const handleClear = () => {
    setLocalValue("");
    onChange("");
  };

  return (
    <div className={`search-input ${className}`}>
      <Search size={18} className="search-icon" />
      <input
        type="text"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
      />
      {localValue && (
        <button className="search-clear" onClick={handleClear} type="button">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
