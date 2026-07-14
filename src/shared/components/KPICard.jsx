import { memo } from "react";

function KPICardInner({ title, value, subtitle, trend, color }) {
  return (
    <div className="kpi-card">
      <h3>{title}</h3>
      <div className="kpi-value" style={{ color }}>
        {value}
      </div>
      {subtitle && <p className="kpi-subtitle">{subtitle}</p>}
      {trend && (
        <span className={`trend ${trend >= 0 ? "positive" : "negative"}`}>
          {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}%
        </span>
      )}
    </div>
  );
}

export const KPICard = memo(KPICardInner);
