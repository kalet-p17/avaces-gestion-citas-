-- ============================================================
-- FIX: Crear todas las funciones RPC faltantes
-- Ejecutar este archivo en el SQL Editor de Supabase Dashboard
-- ============================================================

-- 1. Obtener permisos de un usuario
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

-- 2. Obtener notificaciones de un usuario
CREATE OR REPLACE FUNCTION get_user_notifications(
  p_user_id UUID,
  p_unread_only BOOLEAN DEFAULT false
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  message TEXT,
  notification_type TEXT,
  is_read BOOLEAN,
  link TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para ver notificaciones de otro usuario';
  END IF;

  RETURN QUERY
  SELECT
    n.id,
    n.title,
    n.message,
    n.notification_type,
    n.is_read,
    n.link,
    n.created_at
  FROM notifications n
  WHERE n.user_id = p_user_id
    AND (NOT p_unread_only OR NOT n.is_read)
  ORDER BY n.created_at DESC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql;

-- 3. Contar notificaciones no leídas
CREATE OR REPLACE FUNCTION count_unread_notifications(p_user_id UUID)
RETURNS BIGINT AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para contar notificaciones de otro usuario';
  END IF;

  RETURN (SELECT COUNT(*) FROM notifications WHERE user_id = p_user_id AND is_read = false);
END;
$$ LANGUAGE plpgsql;

-- 4. Marcar notificación como leída
CREATE OR REPLACE FUNCTION mark_notification_read(p_notification_id UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  UPDATE notifications SET is_read = true WHERE id = p_notification_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql;

-- 5. Marcar todas las notificaciones como leídas
CREATE OR REPLACE FUNCTION mark_all_notifications_read(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para marcar todas las notificaciones de otro usuario';
  END IF;

  UPDATE notifications SET is_read = true WHERE user_id = p_user_id AND is_read = false;
END;
$$ LANGUAGE plpgsql;

-- 6. Verificar si usuario tiene un permiso
CREATE OR REPLACE FUNCTION user_has_permission(p_user_id UUID, p_permission_code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  has_perm BOOLEAN;
  user_role_name TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT r.name INTO user_role_name
  FROM profiles pr
  JOIN roles r ON r.id = pr.role_id
  WHERE pr.id = p_user_id;

  IF user_role_name = 'SUPERADMIN' THEN
    RETURN TRUE;
  END IF;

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

-- 7. Buscar aprendices
CREATE OR REPLACE FUNCTION search_apprentices(
  p_search TEXT DEFAULT '',
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  document_number TEXT,
  email TEXT,
  role_name TEXT,
  dependency_name TEXT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT pr.id, pr.full_name, pr.document_number,
         pr.email, r.name, d.name
  FROM profiles pr
  JOIN roles r ON r.id = pr.role_id
  LEFT JOIN dependencies d ON d.id = pr.dependency_id
  WHERE pr.role_id = 6
    AND (
      p_search = '' OR
      pr.full_name ILIKE '%' || p_search || '%' OR
      pr.document_number ILIKE '%' || p_search || '%'
    )
  ORDER BY pr.full_name
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- 8. Estadísticas del instructor
CREATE OR REPLACE FUNCTION get_instructor_stats(p_user_id UUID)
RETURNS TABLE (
  total_novelties BIGINT,
  total_apprentices BIGINT,
  recent_novelties BIGINT,
  critical_novelties BIGINT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'No tiene permiso para ver estadísticas de otro instructor';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM novelties WHERE instructor_id = p_user_id)::BIGINT,
    (SELECT COUNT(DISTINCT apprentice_id) FROM novelties WHERE instructor_id = p_user_id)::BIGINT,
    (SELECT COUNT(*) FROM novelties WHERE instructor_id = p_user_id AND created_at >= NOW() - INTERVAL '30 days')::BIGINT,
    (SELECT COUNT(*) FROM novelties WHERE instructor_id = p_user_id AND severity IN ('high','critical'))::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- 9. Dashboard del aprendiz
CREATE OR REPLACE FUNCTION get_apprentice_dashboard(p_user_id UUID)
RETURNS TABLE (
  total_appointments BIGINT,
  pending_appointments BIGINT,
  completed_appointments BIGINT,
  enrolled_activities BIGINT,
  pending_requests BIGINT,
  unread_notifications BIGINT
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
    (SELECT COUNT(*) FROM activity_enrollments WHERE user_id = p_user_id AND status = 'enrolled')::BIGINT,
    (SELECT COUNT(*) FROM requests WHERE user_id = p_user_id AND status = 'pending')::BIGINT,
    (SELECT COUNT(*) FROM notifications WHERE user_id = p_user_id AND is_read = false)::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- 10. Dashboard del profesional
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
    (SELECT COUNT(DISTINCT user_id) FROM appointments WHERE professional_id = p_user_id)::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- 11. Dashboard del admin
CREATE OR REPLACE FUNCTION get_admin_dashboard()
RETURNS TABLE (
  total_users BIGINT,
  active_users BIGINT,
  total_apprentices BIGINT,
  total_professionals BIGINT,
  total_appointments BIGINT,
  appointments_this_month BIGINT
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
    (SELECT COUNT(*) FROM appointments WHERE scheduled_date >= DATE_TRUNC('month', CURRENT_DATE))::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- 12. KPIs del dashboard de coordinación
CREATE OR REPLACE FUNCTION get_dashboard_kpis(
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  total_appointments BIGINT,
  completed_appointments BIGINT,
  pending_appointments BIGINT,
  cancelled_appointments BIGINT,
  avg_wait_days NUMERIC,
  no_show_rate NUMERIC
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM appointments
     WHERE (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE status = 'completed'
     AND (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE status = 'pending'
     AND (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE status = 'cancelled'
     AND (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::BIGINT,
    (SELECT ROUND(AVG(scheduled_date - created_at::date), 1) FROM appointments
     WHERE status IN ('completed','confirmed')
       AND (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::NUMERIC,
    (SELECT CASE WHEN COUNT(*) > 0
       THEN ROUND((COUNT(*) FILTER (WHERE status = 'no_show')::NUMERIC / COUNT(*)::NUMERIC) * 100, 1)
       ELSE 0 END
     FROM appointments
     WHERE (start_date IS NULL OR scheduled_date >= start_date)
       AND (end_date IS NULL OR scheduled_date <= end_date))::NUMERIC;
END;
$$ LANGUAGE plpgsql;

-- 13. Citas mensuales
CREATE OR REPLACE FUNCTION get_monthly_appointments(year_param INTEGER DEFAULT NULL)
RETURNS TABLE (
  month_name TEXT,
  total BIGINT,
  completed BIGINT,
  cancelled BIGINT
) AS $$
DECLARE
  yr INTEGER := COALESCE(year_param, EXTRACT(YEAR FROM CURRENT_DATE));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    to_char(d, 'Mon') AS month_name,
    COUNT(a.id) FILTER (WHERE EXTRACT(MONTH FROM a.scheduled_date) = EXTRACT(MONTH FROM d))::BIGINT,
    COUNT(a.id) FILTER (WHERE EXTRACT(MONTH FROM a.scheduled_date) = EXTRACT(MONTH FROM d) AND a.status = 'completed')::BIGINT,
    COUNT(a.id) FILTER (WHERE EXTRACT(MONTH FROM a.scheduled_date) = EXTRACT(MONTH FROM d) AND a.status = 'cancelled')::BIGINT
  FROM generate_series(
    make_date(yr, 1, 1),
    make_date(yr, 12, 1),
    '1 month'::interval
  ) d
  LEFT JOIN appointments a ON EXTRACT(MONTH FROM a.scheduled_date) = EXTRACT(MONTH FROM d)
    AND EXTRACT(YEAR FROM a.scheduled_date) = yr
  GROUP BY d
  ORDER BY d;
END;
$$ LANGUAGE plpgsql;
