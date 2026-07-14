-- ============================================================
-- MIGRACIÓN: Sistema de recordatorios automáticos de citas
-- Fecha: 2026-07-06
-- Descripción: Columnas de deduplicación, función mejorada
--              de recordatorios (24h, 2h, 30min) y
--              actualización del CHECK de status
-- ============================================================

-- ============================================================
-- 1. AGREGAR 'rescheduled' al CHECK de status de appointments
-- ============================================================

ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE appointments ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending','confirmed','completed','cancelled','no_show','rescheduled'));

-- ============================================================
-- 2. COLUMNAS DE DEDUPLICACIÓN DE RECORDATORIOS
-- ============================================================

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS reminder_24h_sent BOOLEAN DEFAULT false;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS reminder_2h_sent BOOLEAN DEFAULT false;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS reminder_30min_sent BOOLEAN DEFAULT false;

-- Índices para el cron job de recordatorios
CREATE INDEX IF NOT EXISTS idx_appointments_reminder_check
  ON appointments(scheduled_date, scheduled_time, status)
  WHERE status IN ('pending', 'confirmed', 'rescheduled');

-- ============================================================
-- 3. FUNCIÓN MEJORADA: Enviar recordatorios (24h, 2h, 30min)
-- ============================================================

CREATE OR REPLACE FUNCTION send_appointment_reminders()
RETURNS void AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_appointment RECORD;
  v_hours_until NUMERIC;
  v_datetime TIMESTAMPTZ;
  v_professional_name TEXT;
  v_dependency_name TEXT;
  v_notif_count INTEGER := 0;
BEGIN
  -- Buscar citas activas que necesiten recordatorios
  FOR v_appointment IN
    SELECT
      a.id,
      a.user_id,
      a.professional_id,
      a.dependency_id,
      a.scheduled_date,
      a.scheduled_time,
      a.status,
      a.reminder_24h_sent,
      a.reminder_2h_sent,
      a.reminder_30min_sent
    FROM appointments a
    WHERE a.status IN ('pending', 'confirmed', 'rescheduled')
      AND a.scheduled_date >= CURRENT_DATE
  LOOP
    -- Calcular fecha/hora de la cita como TIMESTAMPTZ
    v_datetime := (v_appointment.scheduled_date || ' ' || v_appointment.scheduled_time)::TIMESTAMPTZ;
    v_hours_until := EXTRACT(EPOCH FROM (v_datetime - v_now)) / 3600;

    -- Obtener nombre del profesional
    SELECT full_name INTO v_professional_name
    FROM profiles WHERE id = v_appointment.professional_id;

    -- Obtener nombre de la dependencia
    SELECT name INTO v_dependency_name
    FROM dependencies WHERE id = v_appointment.dependency_id;

    -- ========================================
    -- RECORDATORIO 24 HORAS ANTES
    -- ========================================
    IF v_hours_until BETWEEN 23 AND 25
       AND v_appointment.reminder_24h_sent = false
    THEN
      -- Notificar al aprendiz
      INSERT INTO notifications (user_id, title, message, notification_type, link)
      VALUES (
        v_appointment.user_id,
        'Recordatorio: Tu cita es mañana',
        'Tu cita con ' || COALESCE(v_dependency_name, 'la dependencia') ||
        ' es mañana (' || TO_CHAR(v_appointment.scheduled_date, 'DD/MM/YYYY') ||
        ') a las ' || TO_CHAR(v_appointment.scheduled_time, 'HH24:MI') || '.',
        'info',
        '/dashboard'
      );

      -- Notificar al profesional
      IF v_appointment.professional_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, message, notification_type, link)
        VALUES (
          v_appointment.professional_id,
          'Recordatorio: Cita pendiente mañana',
          'Tienes una cita programada para mañana (' ||
          TO_CHAR(v_appointment.scheduled_date, 'DD/MM/YYYY') ||
          ') a las ' || TO_CHAR(v_appointment.scheduled_time, 'HH24:MI') || '.',
          'info',
          '/professional'
        );
      END IF;

      -- Marcar como enviado
      UPDATE appointments SET reminder_24h_sent = true WHERE id = v_appointment.id;
      v_notif_count := v_notif_count + 1;
    END IF;

    -- ========================================
    -- RECORDATORIO 2 HORAS ANTES
    -- ========================================
    IF v_hours_until BETWEEN 1.5 AND 2.5
       AND v_appointment.reminder_2h_sent = false
    THEN
      -- Notificar al aprendiz
      INSERT INTO notifications (user_id, title, message, notification_type, link)
      VALUES (
        v_appointment.user_id,
        'Recordatorio: Tu cita es en 2 horas',
        'Tu cita con ' || COALESCE(v_dependency_name, 'la dependencia') ||
        ' es en 2 horas (' || TO_CHAR(v_appointment.scheduled_time, 'HH24:MI') || ').',
        'warning',
        '/dashboard'
      );

      -- Notificar al profesional
      IF v_appointment.professional_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, message, notification_type, link)
        VALUES (
          v_appointment.professional_id,
          'Recordatorio: Cita en 2 horas',
          'Tienes una cita programada en 2 horas (' ||
          TO_CHAR(v_appointment.scheduled_time, 'HH24:MI') || ').',
          'warning',
          '/professional'
        );
      END IF;

      UPDATE appointments SET reminder_2h_sent = true WHERE id = v_appointment.id;
      v_notif_count := v_notif_count + 1;
    END IF;

    -- ========================================
    -- RECORDATORIO 30 MINUTOS ANTES
    -- ========================================
    IF v_hours_until BETWEEN 0.4 AND 0.6
       AND v_appointment.reminder_30min_sent = false
    THEN
      -- Notificar al aprendiz
      INSERT INTO notifications (user_id, title, message, notification_type, link)
      VALUES (
        v_appointment.user_id,
        'Recordatorio: Tu cita es en 30 minutos',
        'Tu cita con ' || COALESCE(v_dependency_name, 'la dependencia') ||
        ' es en 30 minutos. ¡No olvides asistir!',
        'warning',
        '/dashboard'
      );

      -- Notificar al profesional
      IF v_appointment.professional_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, message, notification_type, link)
        VALUES (
          v_appointment.professional_id,
          'Recordatorio: Cita en 30 minutos',
          'Tienes una cita programada en 30 minutos. Prepárate para la atención.',
          'warning',
          '/professional'
        );
      END IF;

      UPDATE appointments SET reminder_30min_sent = true WHERE id = v_appointment.id;
      v_notif_count := v_notif_count + 1;
    END IF;

  END LOOP;

  -- Log opcional: registrar ejecución
  RAISE NOTICE 'Recordatorios enviados: %', v_notif_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 4. FUNCIÓN: Resetear flags de recordatorio (para reprogramación)
-- ============================================================

CREATE OR REPLACE FUNCTION reset_reminder_flags_on_reschedule()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.scheduled_date != NEW.scheduled_date
     OR OLD.scheduled_time != NEW.scheduled_time
  THEN
    NEW.reminder_24h_sent := false;
    NEW.reminder_2h_sent := false;
    NEW.reminder_30min_sent := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_appointment_reschedule ON appointments;
CREATE TRIGGER on_appointment_reschedule
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION reset_reminder_flags_on_reschedule();

-- ============================================================
-- 5. FUNCIÓN: RPC para ejecutar recordatorios desde el cliente
-- ============================================================

CREATE OR REPLACE FUNCTION trigger_reminders()
RETURNS JSONB AS $$
DECLARE
  v_start TIMESTAMPTZ := clock_timestamp();
BEGIN
  PERFORM send_appointment_reminders();
  RETURN jsonb_build_object(
    'success', true,
    'executed_at', v_start,
    'duration_ms', EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start)::INTEGER
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
