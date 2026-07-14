-- ============================================================
-- MIGRACIÓN: Configuración de horarios y duración de citas
-- Fecha: 2026-07-06
-- ============================================================

-- ============================================================
-- 1. CONFIGURACIÓN DE DURACIÓN DE CITAS
-- ============================================================

INSERT INTO system_config (key, value, description) VALUES
  ('appointment_duration_minutes', '30', 'Duración de cada cita en minutos'),
  ('slot_interval_minutes', '30', 'Intervalo entre slots de tiempo (30 = cada hora en punto y media)'),
  ('max_daily_appointments_per_professional', '20', 'Máximo de citas por profesional por día'),
  ('allow_same_day_appointments', 'false', 'Permitir agendar citas el mismo día'),
  ('cancellation_deadline_hours', '2', 'Horas mínimas antes para cancelar/editar una cita')
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- 2. FUNCIÓN: Obtener slots disponibles para una dependencia+fecha
-- ============================================================

CREATE OR REPLACE FUNCTION get_available_slots(
  p_dependency_id INTEGER,
  p_date DATE
)
RETURNS TABLE (
  slot_time TIME,
  is_available BOOLEAN,
  professional_name TEXT,
  professional_id UUID
) AS $$
DECLARE
  v_duration INTEGER;
  v_day_of_week INTEGER;
BEGIN
  -- Obtener duración de las configuración
  v_duration := (
    SELECT COALESCE(value::INTEGER, 30)
    FROM system_config WHERE key = 'appointment_duration_minutes'
  );

  -- Obtener el día de semana (0=Lunes en schedule_blocks)
  v_day_of_week := EXTRACT(DOW FROM p_date);
  -- Convertir: DOW usa 0=Domingo, necesitamos 0=Lunes
  v_day_of_week := CASE WHEN v_day_of_week = 0 THEN 6 ELSE v_day_of_week - 1 END;

  RETURN QUERY
  SELECT
    sb.start_time + (gs.slot_index * (v_duration || ' minutes')::INTERVAL)::TIME AS slot_time,
    NOT EXISTS (
      SELECT 1 FROM appointments a
      WHERE a.dependency_id = p_dependency_id
        AND a.scheduled_date = p_date
        AND a.scheduled_time = sb.start_time + (gs.slot_index * (v_duration || ' minutes')::INTERVAL)::TIME
        AND a.status IN ('pending', 'confirmed', 'rescheduled')
    ) AS is_available,
    p.full_name AS professional_name,
    p.id AS professional_id
  FROM schedule_blocks sb
  JOIN profiles p ON p.id = sb.professional_id
  CROSS JOIN generate_series(
    0,
    GREATEST(
      CEIL(EXTRACT(EPOCH FROM (sb.end_time - sb.start_time)) / (v_duration * 60))::INTEGER - 1,
      0
    )
  ) AS gs(slot_index)
  WHERE sb.dependency_id = p_dependency_id
    AND sb.day_of_week = v_day_of_week
    AND sb.is_active = true
    AND p.is_active = true
    AND (sb.start_time + (gs.slot_index * (v_duration || ' minutes')::INTERVAL) < sb.end_time)
  ORDER BY sb.start_time, gs.slot_index;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 3. FUNCIÓN: Obtener horarios de una dependencia
-- ============================================================

CREATE OR REPLACE FUNCTION get_dependency_schedule(p_dependency_id INTEGER)
RETURNS TABLE (
  day_of_week INTEGER,
  day_name TEXT,
  start_time TIME,
  end_time TIME,
  professional_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sb.day_of_week,
    CASE sb.day_of_week
      WHEN 0 THEN 'Lunes'
      WHEN 1 THEN 'Martes'
      WHEN 2 THEN 'Miércoles'
      WHEN 3 THEN 'Jueves'
      WHEN 4 THEN 'Viernes'
      WHEN 5 THEN 'Sábado'
      WHEN 6 THEN 'Domingo'
    END AS day_name,
    sb.start_time,
    sb.end_time,
    p.full_name AS professional_name
  FROM schedule_blocks sb
  JOIN profiles p ON p.id = sb.professional_id
  WHERE sb.dependency_id = p_dependency_id
    AND sb.is_active = true
    AND p.is_active = true
  ORDER BY sb.day_of_week, sb.start_time;
END;
$$ LANGUAGE plpgsql;
