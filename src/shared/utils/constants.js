export const ROLES = {
  SUPERADMIN: "SUPERADMIN",
  COORDINACION: "COORDINACION",
  PSICOLOGIA: "PSICOLOGIA",
  ENFERMERIA: "ENFERMERIA",
  TRABAJO_SOCIAL: "TRABAJO_SOCIAL",
  APRENDIZ: "APRENDIZ",
};

export const ROLE_IDS = {
  SUPERADMIN: 1,
  COORDINACION: 2,
  PSICOLOGIA: 3,
  ENFERMERIA: 4,
  TRABAJO_SOCIAL: 5,
  APRENDIZ: 6,
};

export const ROLE_LABELS = {
  [ROLES.SUPERADMIN]: "Superadmin",
  [ROLES.COORDINACION]: "Coordinación",
  [ROLES.PSICOLOGIA]: "Psicología",
  [ROLES.ENFERMERIA]: "Enfermería",
  [ROLES.TRABAJO_SOCIAL]: "Trabajo Social",
  [ROLES.APRENDIZ]: "Aprendiz",
};

export const ROLES_LIST = [
  { id: ROLE_IDS.SUPERADMIN, name: ROLES.SUPERADMIN, label: ROLE_LABELS[ROLES.SUPERADMIN] },
  { id: ROLE_IDS.COORDINACION, name: ROLES.COORDINACION, label: ROLE_LABELS[ROLES.COORDINACION] },
  { id: ROLE_IDS.PSICOLOGIA, name: ROLES.PSICOLOGIA, label: ROLE_LABELS[ROLES.PSICOLOGIA] },
  { id: ROLE_IDS.ENFERMERIA, name: ROLES.ENFERMERIA, label: ROLE_LABELS[ROLES.ENFERMERIA] },
  { id: ROLE_IDS.TRABAJO_SOCIAL, name: ROLES.TRABAJO_SOCIAL, label: ROLE_LABELS[ROLES.TRABAJO_SOCIAL] },
  { id: ROLE_IDS.APRENDIZ, name: ROLES.APRENDIZ, label: ROLE_LABELS[ROLES.APRENDIZ] },
];

export const DEPENDENCY_IDS = {
  GENERAL: 1,
  PSICOLOGIA: 2,
  ENFERMERIA: 3,
  TRABAJO_SOCIAL: 4,
  BIENESTAR: 5,
};

export const DEPENDENCIES_LIST = [
  { id: DEPENDENCY_IDS.GENERAL, name: "General" },
  { id: DEPENDENCY_IDS.PSICOLOGIA, name: "Psicología" },
  { id: DEPENDENCY_IDS.ENFERMERIA, name: "Enfermería" },
  { id: DEPENDENCY_IDS.TRABAJO_SOCIAL, name: "Trabajo Social" },
  { id: DEPENDENCY_IDS.BIENESTAR, name: "Bienestar" },
];

export const APPOINTMENT_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  NO_SHOW: "no_show",
  RESCHEDULED: "rescheduled",
};

export const APPOINTMENT_STATUS_LABELS = {
  [APPOINTMENT_STATUS.PENDING]: "Pendiente",
  [APPOINTMENT_STATUS.CONFIRMED]: "Confirmada",
  [APPOINTMENT_STATUS.COMPLETED]: "Completada",
  [APPOINTMENT_STATUS.CANCELLED]: "Cancelada",
  [APPOINTMENT_STATUS.NO_SHOW]: "No asistió",
  [APPOINTMENT_STATUS.RESCHEDULED]: "Reprogramada",
};

export const APPOINTMENT_STATUS_COLORS = {
  [APPOINTMENT_STATUS.PENDING]: "#f59e0b",
  [APPOINTMENT_STATUS.CONFIRMED]: "#3b82f6",
  [APPOINTMENT_STATUS.COMPLETED]: "#22c55e",
  [APPOINTMENT_STATUS.CANCELLED]: "#6b7280",
  [APPOINTMENT_STATUS.NO_SHOW]: "#ef4444",
  [APPOINTMENT_STATUS.RESCHEDULED]: "#8b5cf6",
};

export const RISK_LEVELS = [
  { value: "low", label: "Bajo", color: "#22c55e" },
  { value: "medium", label: "Medio", color: "#f59e0b" },
  { value: "high", label: "Alto", color: "#ef4444" },
  { value: "critical", label: "Crítico", color: "#dc2626" },
];

export const CONSULTATION_TYPES = [
  { value: "psicologia", label: "Psicología", color: "#8b5cf6" },
  { value: "enfermeria", label: "Enfermería", color: "#ec4899" },
  { value: "trabajo_social", label: "Trabajo Social", color: "#f59e0b" },
  { value: "general", label: "General", color: "#6b7280" },
  { value: "seguimiento", label: "Seguimiento", color: "#3b82f6" },
];

export const ACTIVITY_TYPES = [
  { value: "taller", label: "Taller" },
  { value: "charla", label: "Charla" },
  { value: "capacitacion", label: "Capacitación" },
  { value: "evento", label: "Evento" },
  { value: "jornada", label: "Jornada" },
];

export const PQRS_TYPES = [
  { value: "queja", label: "Queja", color: "#ef4444" },
  { value: "reclamo", label: "Reclamo", color: "#f59e0b" },
  { value: "sugerencia", label: "Sugerencia", color: "#3b82f6" },
  { value: "felicitacion", label: "Felicitación", color: "#22c55e" },
  { value: "peticion", label: "Petición", color: "#8b5cf6" },
];

export const DEPENDENCY_COLORS = {
  Psicología: "#8b5cf6",
  Enfermería: "#ec4899",
  "Trabajo Social": "#f59e0b",
  Administración: "#6b7280",
  Coordinación: "#3b82f6",
};

export const DAYS_OF_WEEK = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

export const HOURS_RANGE = Array.from({ length: 10 }, (_, i) => i + 8);

export const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
