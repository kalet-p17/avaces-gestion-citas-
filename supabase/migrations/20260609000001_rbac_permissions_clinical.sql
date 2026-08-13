-- ============================================================
-- MIGRACIÓN: Sistema de permisos dinámico + Historial clínico
-- Fecha: 2026-06-09
-- ============================================================

-- ============================================================
-- 1. TABLA DE PERMISOS
-- ============================================================

CREATE TABLE IF NOT EXISTS permissions (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  module TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabla intermedia roles-permisos
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- ============================================================
-- 2. HISTORIAL CLÍNICO/SOCIAL
-- ============================================================

CREATE TABLE IF NOT EXISTS clinical_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  apprentice_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES profiles(id),
  dependency_id INTEGER REFERENCES dependencies(id),
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  consultation_type TEXT NOT NULL DEFAULT 'general'
    CHECK (consultation_type IN ('psicologia','enfermeria','trabajo_social','general','seguimiento')),
  chief_complaint TEXT,
  observations TEXT NOT NULL,
  treatment_plan TEXT,
  follow_up_notes TEXT,
  risk_level TEXT DEFAULT 'low'
    CHECK (risk_level IN ('low','medium','high','critical')),
  next_appointment_date DATE,
  is_confidential BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 3. PERMISOS DEL SISTEMA
-- ============================================================

-- Módulo: Citas
INSERT INTO permissions (code, name, description, module) VALUES
  ('appointments.view_own', 'Ver propias citas', 'Ver citas propias del aprendiz', 'appointments'),
  ('appointments.create', 'Crear citas', 'Solicitar nuevas citas', 'appointments'),
  ('appointments.cancel_own', 'Cancelar propias citas', 'Cancelar citas pendientes propias', 'appointments'),
  ('appointments.view_dependency', 'Ver citas de dependencia', 'Ver citas de la dependencia asignada', 'appointments'),
  ('appointments.manage', 'Gestionar citas', 'Confirmar, completar, cancelar citas', 'appointments'),
  ('appointments.view_all', 'Ver todas las citas', 'Ver todas las citas del sistema', 'appointments')

-- Módulo: Actividades
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('activities.view', 'Ver actividades', 'Ver actividades disponibles', 'activities'),
  ('activities.enroll', 'Inscribirse en actividades', 'Inscribirse en actividades de bienestar', 'activities'),
  ('activities.manage', 'Gestionar actividades', 'Crear, editar, eliminar actividades', 'activities'),
  ('activities.approve', 'Aprobar inscripciones', 'Aprobar solicitudes de inscripción', 'activities')

-- Módulo: Usuarios
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('users.view_own', 'Ver propio perfil', 'Ver perfil propio', 'users'),
  ('users.edit_own', 'Editar propio perfil', 'Editar información personal', 'users'),
  ('users.view_all', 'Ver todos los usuarios', 'Ver todos los usuarios del sistema', 'users'),
  ('users.manage', 'Gestionar usuarios', 'Crear, editar, desactivar usuarios', 'users'),
  ('users.manage_roles', 'Gestionar roles', 'Asignar y cambiar roles', 'users')

-- Módulo: Reportes
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('reports.view_dependency', 'Ver reportes de dependencia', 'Ver estadísticas de su dependencia', 'reports'),
  ('reports.view_all', 'Ver todos los reportes', 'Ver reportes globales del sistema', 'reports'),
  ('reports.export', 'Exportar reportes', 'Exportar reportes a CSV/Excel/PDF', 'reports')

-- Módulo: Novedades
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('novelties.create', 'Crear novedades', 'Registrar novedades de aprendices', 'novelties'),
  ('novelties.view_own', 'Ver propias novedades', 'Ver novedades propias del aprendiz', 'novelties'),
  ('novelties.view_dependency', 'Ver novedades de dependencia', 'Ver novedades de la dependencia', 'novelties'),
  ('novelties.manage', 'Gestionar novedades', 'Administrar todas las novedades', 'novelties')

-- Módulo: Historial clínico
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('clinical.create', 'Crear registros clínicos', 'Crear entradas en historial clínico', 'clinical'),
  ('clinical.view_dependency', 'Ver historial de dependencia', 'Ver historial de la dependencia', 'clinical'),
  ('clinical.view_all', 'Ver todo el historial', 'Ver historial completo del sistema', 'clinical'),
  ('clinical.manage', 'Gestionar historial', 'Editar y eliminar registros clínicos', 'clinical')

-- Módulo: Notificaciones
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('notifications.view', 'Ver notificaciones', 'Ver propias notificaciones', 'notifications'),
  ('notifications.send', 'Enviar notificaciones', 'Crear notificaciones para usuarios', 'notifications')

-- Módulo: Auditoría
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('audit.view', 'Ver auditoría', 'Ver registros de auditoría', 'audit'),
  ('audit.manage', 'Gestionar auditoría', 'Administrar logs de auditoría', 'audit')

-- Módulo: Configuración
ON CONFLICT (code) DO NOTHING;
INSERT INTO permissions (code, name, description, module) VALUES
  ('config.view', 'Ver configuración', 'Ver configuración del sistema', 'config'),
  ('config.manage', 'Gestionar configuración', 'Editar configuración del sistema', 'config')
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- 4. ASIGNAR PERMISOS A ROLES
-- ============================================================

-- SUPERADMIN: Todos los permisos
INSERT INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions
ON CONFLICT DO NOTHING;

-- COORDINACION
INSERT INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE code IN (
  'appointments.view_all', 'appointments.manage',
  'activities.view', 'activities.manage', 'activities.approve',
  'users.view_all', 'users.view_own', 'users.edit_own',
  'reports.view_all', 'reports.view_dependency', 'reports.export',
  'novelties.create', 'novelties.view_dependency', 'novelties.manage',
  'clinical.view_dependency', 'clinical.create',
  'notifications.view', 'notifications.send',
  'audit.view'
)
ON CONFLICT DO NOTHING;

-- PSICOLOGIA / ENFERMERIA / TRABAJO_SOCIAL (roles 3, 4, 5)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM (VALUES (3), (4), (5)) AS r(id)
CROSS JOIN permissions p
WHERE p.code IN (
  'appointments.view_dependency', 'appointments.manage',
  'activities.view',
  'users.view_own', 'users.edit_own',
  'reports.view_dependency', 'reports.export',
  'novelties.create', 'novelties.view_dependency',
  'clinical.create', 'clinical.view_dependency',
  'notifications.view'
)
ON CONFLICT DO NOTHING;

-- APRENDIZ
INSERT INTO role_permissions (role_id, permission_id)
SELECT 6, id FROM permissions WHERE code IN (
  'appointments.view_own', 'appointments.create', 'appointments.cancel_own',
  'activities.view', 'activities.enroll',
  'users.view_own', 'users.edit_own',
  'novelties.view_own',
  'notifications.view'
)
ON CONFLICT DO NOTHING;

-- ============================================================
-- 5. RPC: Obtener permisos de un usuario
-- ============================================================

CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS TABLE (permission_code TEXT) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para ver permisos de otro usuario';
  END IF;

  RETURN QUERY
  SELECT DISTINCT p.code
  FROM permissions p
  INNER JOIN role_permissions rp ON rp.permission_id = p.id
  INNER JOIN profiles pr ON pr.role_id = rp.role_id
  WHERE pr.id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 6. RPC: Verificar si usuario tiene un permiso
-- ============================================================

CREATE OR REPLACE FUNCTION user_has_permission(p_user_id UUID, p_permission_code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  has_perm BOOLEAN;
  role_perms JSONB;
  user_role_name TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  -- Obtener el nombre del rol del usuario
  SELECT r.name INTO user_role_name
  FROM profiles pr
  JOIN roles r ON r.id = pr.role_id
  WHERE pr.id = p_user_id;

  -- Si es SUPERADMIN, tiene todos los permisos
  IF user_role_name = 'SUPERADMIN' THEN
    RETURN TRUE;
  END IF;

  -- Verificar en role_permissions
  SELECT EXISTS(
    SELECT 1
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    WHERE rp.role_id = (SELECT role_id FROM profiles WHERE id = p_user_id)
    AND p.code = p_permission_code
  ) INTO has_perm;

  RETURN has_perm;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 7. RPC: Dashboard del aprendiz
-- ============================================================

CREATE OR REPLACE FUNCTION get_apprentice_dashboard(p_user_id UUID)
RETURNS TABLE (
  total_appointments BIGINT,
  pending_appointments BIGINT,
  completed_appointments BIGINT,
  next_appointment_date DATE,
  next_appointment_time TIME,
  next_dependency_name TEXT,
  enrolled_activities BIGINT,
  pending_requests BIGINT,
  unread_notifications BIGINT,
  total_novelties BIGINT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para ver el dashboard de otro usuario';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM appointments WHERE user_id = p_user_id)::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE user_id = p_user_id AND status = 'pending')::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE user_id = p_user_id AND status = 'completed')::BIGINT,
    (SELECT scheduled_date FROM appointments WHERE user_id = p_user_id AND status IN ('pending','confirmed') AND scheduled_date >= CURRENT_DATE ORDER BY scheduled_date LIMIT 1),
    (SELECT scheduled_time FROM appointments WHERE user_id = p_user_id AND status IN ('pending','confirmed') AND scheduled_date >= CURRENT_DATE ORDER BY scheduled_date, scheduled_time LIMIT 1),
    (SELECT d.name FROM appointments a JOIN dependencies d ON d.id = a.dependency_id WHERE a.user_id = p_user_id AND a.status IN ('pending','confirmed') AND a.scheduled_date >= CURRENT_DATE ORDER BY a.scheduled_date LIMIT 1),
    (SELECT COUNT(*) FROM activity_enrollments WHERE user_id = p_user_id AND status = 'enrolled')::BIGINT,
    (SELECT COUNT(*) FROM requests WHERE user_id = p_user_id AND status = 'pending')::BIGINT,
    (SELECT COUNT(*) FROM notifications WHERE user_id = p_user_id AND is_read = false)::BIGINT,
    (SELECT COUNT(*) FROM novelties WHERE apprentice_id = p_user_id)::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 8. RPC: Dashboard del profesional
-- ============================================================

CREATE OR REPLACE FUNCTION get_professional_dashboard(p_user_id UUID)
RETURNS TABLE (
  today_appointments BIGINT,
  pending_appointments BIGINT,
  completed_today BIGINT,
  weekly_appointments BIGINT,
  total_patients BIGINT,
  avg_wait_days NUMERIC,
  no_show_rate NUMERIC,
  upcoming_appointments JSONB
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para ver el dashboard profesional de otro usuario';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM appointments WHERE professional_id = p_user_id AND scheduled_date = CURRENT_DATE)::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE professional_id = p_user_id AND status = 'pending')::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE professional_id = p_user_id AND scheduled_date = CURRENT_DATE AND status = 'completed')::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE professional_id = p_user_id AND scheduled_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days')::BIGINT,
    (SELECT COUNT(DISTINCT user_id) FROM appointments WHERE professional_id = p_user_id)::BIGINT,
    (SELECT ROUND(AVG(scheduled_date - created_at::date), 1) FROM appointments WHERE professional_id = p_user_id AND status IN ('completed','confirmed'))::NUMERIC,
    (SELECT CASE WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE status = 'no_show')::NUMERIC / COUNT(*)::NUMERIC) * 100, 1) ELSE 0 END FROM appointments WHERE professional_id = p_user_id)::NUMERIC,
    (SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', a.id,
      'date', a.scheduled_date,
      'time', a.scheduled_time,
      'status', a.status,
      'reason', a.reason,
      'apprentice', pr.full_name
    ) ORDER BY a.scheduled_date, a.scheduled_time), '[]'::jsonb)
    FROM appointments a
    JOIN profiles pr ON pr.id = a.user_id
    WHERE a.professional_id = p_user_id
    AND a.scheduled_date >= CURRENT_DATE
    AND a.status IN ('pending','confirmed')
    LIMIT 10);
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 9. RPC: Dashboard del admin
-- ============================================================

CREATE OR REPLACE FUNCTION get_admin_dashboard()
RETURNS TABLE (
  total_users BIGINT,
  active_users BIGINT,
  total_apprentices BIGINT,
  total_professionals BIGINT,
  total_appointments BIGINT,
  appointments_this_month BIGINT,
  total_activities BIGINT,
  active_activities BIGINT,
  total_novelties BIGINT,
  critical_novelties BIGINT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM profiles)::BIGINT,
    (SELECT COUNT(*) FROM profiles WHERE is_active = true)::BIGINT,
    (SELECT COUNT(*) FROM profiles WHERE role_id = 6)::BIGINT,
    (SELECT COUNT(*) FROM profiles WHERE role_id IN (3,4,5) AND is_active = true)::BIGINT,
    (SELECT COUNT(*) FROM appointments)::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE scheduled_date >= DATE_TRUNC('month', CURRENT_DATE))::BIGINT,
    (SELECT COUNT(*) FROM activities)::BIGINT,
    (SELECT COUNT(*) FROM activities WHERE status = 'active')::BIGINT,
    (SELECT COUNT(*) FROM novelties)::BIGINT,
    (SELECT COUNT(*) FROM novelties WHERE severity IN ('high','critical'))::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 10. RPC: Recordatorios de citas (para cron job)
-- ============================================================
-- NOTA: Esta función fue superseded por la versión mejorada en
-- 20260706000000_reminders_system.sql (24h + 2h + 30min).
-- Si se ejecutan ambas migraciones, la segunda sobreescribe esta
-- con CREATE OR REPLACE. Se mantiene aquí por compatibilidad
-- con migraciones existentes que puedan haber parado antes de
-- la migración de reminders.
-- ============================================================

CREATE OR REPLACE FUNCTION send_appointment_reminders()
RETURNS void AS $$
DECLARE
  _auth_role TEXT;
BEGIN
  -- Permitir ejecuci n con service_role (trabajo de cron) o usuario autenticado
  _auth_role := auth.role();
  IF _auth_role != 'service_role' AND auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado ni servicio de cron';
  END IF;

  INSERT INTO notifications (user_id, title, message, notification_type, link)
  SELECT
    a.user_id,
    'Recordatorio de cita',
    'Tienes una cita programada para mañana ' || a.scheduled_date || ' a las ' || a.scheduled_time || ' en ' || d.name || '.',
    'info',
    '/dashboard'
  FROM appointments a
  JOIN dependencies d ON d.id = a.dependency_id
  WHERE a.scheduled_date = CURRENT_DATE + INTERVAL '1 day'
    AND a.status IN ('pending', 'confirmed')
    AND NOT EXISTS (
      SELECT 1 FROM notifications n
      WHERE n.user_id = a.user_id
      AND n.title = 'Recordatorio de cita'
      AND n.created_at >= CURRENT_DATE
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 11. RLS para nuevas tablas
-- ============================================================

ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinical_history ENABLE ROW LEVEL SECURITY;

-- Permissions: todos autenticados pueden leer
CREATE POLICY "Authenticated can read permissions" ON permissions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Role permissions: admin puede gestionar
CREATE POLICY "Admins manage role permissions" ON role_permissions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

CREATE POLICY "Authenticated can read role permissions" ON role_permissions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Clinical history: profesionales de su dependencia, admin todo
CREATE POLICY "Professionals view dependency clinical" ON clinical_history
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
    OR professional_id = auth.uid()
    OR (
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (3,4,5))
      AND EXISTS (
        SELECT 1 FROM profiles pr WHERE pr.id = auth.uid()
        AND pr.dependency_id = clinical_history.dependency_id
      )
    )
    OR apprentice_id = auth.uid()
  );

CREATE POLICY "Professionals create clinical records" ON clinical_history
  FOR INSERT WITH CHECK (
    professional_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2,3,4,5))
  );

CREATE POLICY "Professionals update own clinical records" ON clinical_history
  FOR UPDATE USING (
    professional_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

-- ============================================================
-- 12. Trigger: auto-actualizar updated_at en clinical_history
-- ============================================================

CREATE TRIGGER update_clinical_history_updated_at
  BEFORE UPDATE ON clinical_history
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
