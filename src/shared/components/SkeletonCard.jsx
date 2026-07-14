import { memo } from "react";

/**
 * SkeletonCard - Componente de carga reutilizable
 * Muestra animación de carga mientras los datos se obtienen
 */
function SkeletonCardInner({ lines = 3, className = "", height = "1rem" }) {
  return (
    <div className={`skeleton-card ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton-line"
          style={{
            width: `${50 + (i % 4) * 12}%`,
            height,
          }}
        />
      ))}
    </div>
  );
}

export const SkeletonCard = memo(SkeletonCardInner);

/**
 * SkeletonGrid - Grid de skeletons para dashboards
 */
function SkeletonGridInner({ count = 4, lines = 3 }) {
  return (
    <div className="skeleton-grid">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} className="skeleton-grid-item" />
      ))}
    </div>
  );
}

export const SkeletonGrid = memo(SkeletonGridInner);

/**
 * SkeletonKPI - Skeleton para tarjetas KPI
 */
function SkeletonKPIInner() {
  return (
    <div className="skeleton-kpi">
      <div className="skeleton-kpi-icon" />
      <div className="skeleton-kpi-content">
        <div className="skeleton-line" style={{ width: "60%", height: "1.5rem" }} />
        <div className="skeleton-line" style={{ width: "80%", height: "0.875rem" }} />
      </div>
    </div>
  );
}

export const SkeletonKPI = memo(SkeletonKPIInner);

/**
 * SkeletonTable - Skeleton para tablas
 */
function SkeletonTableInner({ rows = 5, cols = 4 }) {
  return (
    <div className="skeleton-table">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="skeleton-table-row">
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="skeleton-line"
              style={{ width: `${40 + (colIdx % 5) * 12}%`, height: "1rem" }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export const SkeletonTable = memo(SkeletonTableInner);
