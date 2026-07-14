import { useEffect, useState } from "react";
import { useAdmin } from "../hooks/useAdmin";
import { Save } from "lucide-react";

export function SystemConfigPanel() {
  const { config, fetchConfig, updateConfig } = useAdmin();
  const [localConfig, setLocalConfig] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  useEffect(() => {
    if (config) setLocalConfig(config);
  }, [config]);

  const handleChange = (key, value) => {
    setLocalConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (key) => {
    setSaving(true);
    try {
      await updateConfig(key, localConfig[key]);
    } catch {
      // error toasted by hook
    } finally {
      setSaving(false);
    }
  };

  if (!config || Object.keys(config).length === 0) {
    return (
      <div className="admin-section">
        <h2>Configuración del Sistema</h2>
        <p className="empty-state">No hay configuración disponible.</p>
      </div>
    );
  }

  return (
    <div className="admin-section">
      <h2>Configuración del Sistema</h2>

      <div className="config-grid">
        {Object.entries(localConfig).map(([key, value]) => (
          <div key={key} className="config-item">
            <label className="config-key">{key}</label>
            <div className="config-row">
              <input
                type="text"
                value={value}
                onChange={(e) => handleChange(key, e.target.value)}
                className="config-input"
              />
              <button
                className="btn-icon"
                onClick={() => handleSave(key)}
                disabled={saving || value === config[key]}
                title="Guardar"
              >
                <Save size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
