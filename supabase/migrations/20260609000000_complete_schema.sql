-- ============================================================
-- SISTEMA DE BIENESTAR SENA - MIGRACIÓN COMPLETA
-- Fecha: 2026-06-09
-- Descripción: Schema completo con tablas, RLS, funciones,
--              triggers y datos iniciales
-- ============================================================

-- ============================================================
-- 1. TABLAS BASE
-- ============================================================

-- Roles del sistema
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  permissions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Dependencias del SENA
CREATE TABLE IF NOT EXISTS dependencies (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#39a900',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Perfiles de usuario (extendido desde auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  document_number TEXT,
  email TEXT,
  phone TEXT,
  role_id INTEGER REFERENCES roles(id) DEFAULT 6,
  dependency_id INTEGER REFERENCES dependencies(id) DEFAULT 1,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Citas médicas/de bienestar
CREATE TABLE IF NOT EXISTS appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  professional_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  dependency_id INTEGER NOT NULL REFERENCES dependencies(id),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','completed','cancelled','no_show')),
  reason TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Actividades de bienestar
CREATE TABLE IF NOT EXISTS activities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  dependency_id INTEGER REFERENCES dependencies(id),
  activity_type TEXT NOT NULL DEFAULT 'taller'
    CHECK (activity_type IN ('taller','charla','capacitacion','evento','jornada')),
  max_participants INTEGER DEFAULT 30,
  current_participants INTEGER DEFAULT 0,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','cancelled','completed')),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inscripciones a actividades
CREATE TABLE IF NOT EXISTS activity_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'enrolled'
    CHECK (status IN ('enrolled','waitlisted','cancelled','attended')),
  enrolled_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(activity_id, user_id)
);

-- Solicitudes de los aprendices (citas, permisos, etc.)
CREATE TABLE IF NOT EXISTS requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL DEFAULT 'appointment'
    CHECK (request_type IN ('appointment','activity','general')),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','cancelled')),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Novedades registradas por instructores
CREATE TABLE IF NOT EXISTS novelties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  apprentice_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  instructor_id UUID NOT NULL REFERENCES profiles(id),
  novelty_type TEXT NOT NULL DEFAULT 'general'
    CHECK (novelty_type IN ('academica','disciplinaria','salud','general','riesgo')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT DEFAULT 'low'
    CHECK (severity IN ('low','medium','high','critical')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Notificaciones del sistema
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'info'
    CHECK (notification_type IN ('info','warning','success','error')),
  is_read BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Registro de auditoría
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Configuración del sistema
CREATE TABLE IF NOT EXISTS system_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 2. ÍNDICES PARA RENDIMIENTO
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_dependency ON profiles(dependency_id);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_professional ON appointments(professional_id);
CREATE INDEX IF NOT EXISTS idx_appointments_dependency ON appointments(dependency_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_appointments_user_status ON appointments(user_id, status);
CREATE INDEX IF NOT EXISTS idx_activities_dependency ON activities(dependency_id);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_dates ON activities(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_enrollments_activity ON activity_enrollments(activity_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON activity_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_user ON requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_novelties_apprentice ON novelties(apprentice_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

-- ============================================================
-- 3. FUNCIÓN: Auto-crear perfil al registrarse
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, document_number, email, role_id, dependency_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Sin nombre'),
    COALESCE(NEW.raw_user_meta_data->>'document_number', ''),
    NEW.email,
    6,  -- Rol APRENDIZ por defecto
    1   -- Dependencia por defecto
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para auto-crear perfil
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 4. FUNCIÓN: Actualizar timestamp updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para auto-actualizar updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_activities_updated_at
  BEFORE UPDATE ON activities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_requests_updated_at
  BEFORE UPDATE ON requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================
-- 5. FUNCIÓN: Auto-actualizar contadores de inscripciones
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_activity_participant_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'enrolled' THEN
    UPDATE activities SET current_participants = current_participants + 1 WHERE id = NEW.activity_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'enrolled' AND NEW.status != 'enrolled' THEN
    UPDATE activities SET current_participants = current_participants - 1 WHERE id = NEW.activity_id;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'enrolled' THEN
    UPDATE activities SET current_participants = current_participants - 1 WHERE id = OLD.activity_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_enrollment_change ON activity_enrollments;
CREATE TRIGGER on_enrollment_change
  AFTER INSERT OR UPDATE OR DELETE ON activity_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_activity_participant_count();

-- ============================================================
-- 6. FUNCIÓN: Notificaciones automáticas al cambiar estado de cita
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_appointment_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'confirmed' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    VALUES (
      NEW.user_id,
      'Cita confirmada',
      'Tu cita del ' || NEW.scheduled_date || ' a las ' || NEW.scheduled_time || ' ha sido confirmada.',
      'success',
      '/dashboard'
    );
  ELSIF OLD.status = 'confirmed' AND NEW.status = 'completed' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    VALUES (
      NEW.user_id,
      'Cita completada',
      'Tu atención del ' || NEW.scheduled_date || ' ha sido completada.',
      'info',
      '/dashboard'
    );
  ELSIF OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    VALUES (
      NEW.user_id,
      'Cita cancelada',
      'Tu cita del ' || NEW.scheduled_date || ' ha sido cancelada.',
      'warning',
      '/dashboard'
    );
  ELSIF OLD.status != 'no_show' AND NEW.status = 'no_show' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    VALUES (
      NEW.user_id,
      'No asistencia registrada',
      'Se ha registrado que no asististe a tu cita del ' || NEW.scheduled_date || '.',
      'error',
      '/dashboard'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_appointment_status_change ON appointments;
CREATE TRIGGER on_appointment_status_change
  AFTER UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_change();

-- ============================================================
-- 7. FUNCIÓN: Notificar al asignar actividad
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_activity_enrollment()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'enrolled' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    SELECT
      NEW.user_id,
      'Inscripción confirmada',
      'Te has inscrito en la actividad: ' || a.title,
      'success',
      '/dashboard'
    FROM activities a WHERE a.id = NEW.activity_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_enrollment_notification ON activity_enrollments;
CREATE TRIGGER on_enrollment_notification
  AFTER INSERT ON activity_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.notify_activity_enrollment();

-- ============================================================
-- 8. FUNCIÓN: Notificar solicitud revisada
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_request_review()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'pending' AND NEW.status != 'pending' THEN
    INSERT INTO notifications (user_id, title, message, notification_type, link)
    VALUES (
      NEW.user_id,
      'Solicitud ' || CASE NEW.status
        WHEN 'approved' THEN 'aprobada'
        WHEN 'rejected' THEN 'rechazada'
        ELSE NEW.status
      END,
      'Tu solicitud "' || NEW.title || '" ha sido ' ||
        CASE NEW.status
          WHEN 'approved' THEN 'aprobada'
          WHEN 'rejected' THEN 'rechazada'
          ELSE NEW.status
        END || '.',
      CASE NEW.status
        WHEN 'approved' THEN 'success'
        WHEN 'rejected' THEN 'error'
        ELSE 'info'
      END,
      '/dashboard'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_request_status_change ON requests;
CREATE TRIGGER on_request_status_change
  AFTER UPDATE ON requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_request_review();

-- ============================================================
-- 9. RPC: Dashboard KPIs
-- ============================================================
-- NOTA: Esta función es sobrescrita por la versión mejorada en
-- 20260609000002_fix_missing_rpc_functions.sql que agrega
-- cancelled_appointments y no_show_rate. Se mantiene aquí
-- por compatibilidad con migraciones existentes.
-- ============================================================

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

-- ============================================================
-- 10. RPC: Tendencia mensual de citas
-- ============================================================

CREATE OR REPLACE FUNCTION get_monthly_appointments(year_param INTEGER DEFAULT NULL)
RETURNS TABLE (
  month TEXT,
  total BIGINT,
  completed BIGINT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  IF year_param IS NULL THEN
    year_param := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;
  END IF;

  RETURN QUERY
  SELECT
    TO_CHAR(scheduled_date, 'Mon') AS month,
    COUNT(*)::BIGINT AS total,
    COUNT(*) FILTER (WHERE status = 'completed')::BIGINT AS completed
  FROM appointments
  WHERE EXTRACT(YEAR FROM scheduled_date) = year_param
  GROUP BY TO_CHAR(scheduled_date, 'Mon'), EXTRACT(MONTH FROM scheduled_date)
  ORDER BY EXTRACT(MONTH FROM scheduled_date);
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 11. RPC: Estadísticas por dependencia
-- ============================================================

CREATE OR REPLACE FUNCTION get_appointments_by_dependency(
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  dependency_name TEXT,
  count BIGINT,
  color TEXT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    d.name AS dependency_name,
    COUNT(a.id)::BIGINT AS count,
    d.color
  FROM appointments a
  JOIN dependencies d ON d.id = a.dependency_id
  WHERE (start_date IS NULL OR a.scheduled_date >= start_date)
    AND (end_date IS NULL OR a.scheduled_date <= end_date)
  GROUP BY d.id, d.name, d.color
  ORDER BY count DESC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 12. RPC: Top profesionales
-- ============================================================

CREATE OR REPLACE FUNCTION get_top_professionals(
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  professional_id UUID,
  full_name TEXT,
  dependency_name TEXT,
  completed_count BIGINT,
  total_count BIGINT,
  efficiency NUMERIC
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    p.id AS professional_id,
    p.full_name,
    d.name AS dependency_name,
    COUNT(a.id) FILTER (WHERE a.status = 'completed')::BIGINT AS completed_count,
    COUNT(a.id)::BIGINT AS total_count,
    CASE WHEN COUNT(a.id) > 0
      THEN ROUND((COUNT(a.id) FILTER (WHERE a.status = 'completed')::NUMERIC / COUNT(a.id)::NUMERIC) * 100, 1)
      ELSE 0
    END AS efficiency
  FROM profiles p
  JOIN dependencies d ON d.id = p.dependency_id
  LEFT JOIN appointments a ON a.professional_id = p.id
    AND (start_date IS NULL OR a.scheduled_date >= start_date)
    AND (end_date IS NULL OR a.scheduled_date <= end_date)
  WHERE p.role_id IN (3, 4, 5)  -- PSICOLOGIA, ENFERMERIA, TRABAJO_SOCIAL
    AND p.is_active = true
  GROUP BY p.id, p.full_name, d.name
  HAVING COUNT(a.id) > 0
  ORDER BY completed_count DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 13. RPC: Obtener notificaciones de un usuario
-- ============================================================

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

-- ============================================================
-- 14. RPC: Contar notificaciones no leídas
-- ============================================================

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

-- ============================================================
-- 15. RPC: Marcar notificación como leída
-- ============================================================

CREATE OR REPLACE FUNCTION mark_notification_read(p_notification_id UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  UPDATE notifications SET is_read = true WHERE id = p_notification_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 16. RPC: Marcar todas como leídas
-- ============================================================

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

-- ============================================================
-- 17. RPC: Estadísticas del instructor
-- ============================================================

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
    (SELECT COUNT(*) FROM novelties WHERE instructor_id = p_user_id
      AND created_at >= CURRENT_DATE - INTERVAL '30 days')::BIGINT,
    (SELECT COUNT(*) FROM novelties WHERE instructor_id = p_user_id
      AND severity IN ('high', 'critical'))::BIGINT;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 18. RPC: Buscar aprendices (para instructores)
-- ============================================================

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
  dependency_name TEXT,
  total_appointments BIGINT,
  pending_appointments BIGINT
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.document_number,
    p.email,
    d.name AS dependency_name,
    (SELECT COUNT(*) FROM appointments WHERE user_id = p.id)::BIGINT,
    (SELECT COUNT(*) FROM appointments WHERE user_id = p.id AND status = 'pending')::BIGINT
  FROM profiles p
  LEFT JOIN dependencies d ON d.id = p.dependency_id
  WHERE p.role_id = 6  -- APRENDIZ
    AND p.is_active = true
    AND (
      p_search = ''
      OR p.full_name ILIKE '%' || p_search || '%'
      OR p.document_number ILIKE '%' || p_search || '%'
      OR p.email ILIKE '%' || p_search || '%'
    )
  ORDER BY p.full_name
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 19. RLS (Row Level Security)
-- ============================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE novelties ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Profiles: los usuarios ven su propio perfil, los admin ven todos
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

-- Appointments: apprentices ven las suyas, profesionales ven las de su dependencia
CREATE POLICY "Apprentices view own appointments" ON appointments
  FOR SELECT USING (
    auth.uid() = user_id
    OR auth.uid() = professional_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role_id IN (3, 4, 5)
      AND p.dependency_id = appointments.dependency_id
    )
  );

CREATE POLICY "Apprentices create own appointments" ON appointments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own appointments" ON appointments
  FOR UPDATE USING (
    auth.uid() = user_id
    OR auth.uid() = professional_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

-- Activities: todos las ven, coordinadores/admin las gestionan
CREATE POLICY "Anyone can view active activities" ON activities
  FOR SELECT USING (true);

CREATE POLICY "Coordinators manage activities" ON activities
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

-- Enrollments: users ven las suyas
CREATE POLICY "Users view own enrollments" ON activity_enrollments
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

CREATE POLICY "Apprentices can enroll" ON activity_enrollments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can cancel own enrollment" ON activity_enrollments
  FOR UPDATE USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

-- Requests: users ven las suyas, coordinadores ven todas
CREATE POLICY "Users view own requests" ON requests
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

CREATE POLICY "Apprentices can create requests" ON requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Coordinators can review requests" ON requests
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

-- Novelties: instructores crean, apprent ven las suyas
CREATE POLICY "Instructors create novelties" ON novelties
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2, 3, 4, 5))
  );

CREATE POLICY "View novelties" ON novelties
  FOR SELECT USING (
    auth.uid() = apprentice_id
    OR auth.uid() = instructor_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
  );

-- Notifications: users ven las suyas
CREATE POLICY "Users view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Audit logs: solo admin
CREATE POLICY "Admins view audit logs" ON audit_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

CREATE POLICY "System can insert audit logs" ON audit_logs
  FOR INSERT WITH CHECK (true);

-- System config: admin lectura, admin escritura
CREATE POLICY "Authenticated can read config" ON system_config
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can update config" ON system_config
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
  );

-- ============================================================
-- 20. DATOS INICIALES
-- ============================================================

-- Roles
INSERT INTO roles (id, name, description, permissions) VALUES
  (1, 'SUPERADMIN', 'Administrador total del sistema', '["*"]'),
  (2, 'COORDINACION', 'Coordinador de Bienestar', '["view_reports","manage_activities","approve_requests","view_all_appointments"]'),
  (3, 'PSICOLOGIA', 'Psicólogo(a)', '["view_appointments","manage_appointments","create_novelties"]'),
  (4, 'ENFERMERIA', 'Enfermero(a)', '["view_appointments","manage_appointments","create_novelties"]'),
  (5, 'TRABAJO_SOCIAL', 'Trabajador(a) Social', '["view_appointments","manage_appointments","create_novelties"]'),
  (6, 'APRENDIZ', 'Aprendiz SENA', '["create_appointments","view_own_appointments","cancel_own_appointments","enroll_activities"]')
ON CONFLICT (id) DO NOTHING;

-- Dependencias
INSERT INTO dependencies (id, name, description, color) VALUES
  (1, 'General', 'Dependencia general', '#6b7280'),
  (2, 'Psicología', 'Servicio de psicología', '#8b5cf6'),
  (3, 'Enfermería', 'Servicio de enfermería', '#ec4899'),
  (4, 'Trabajo Social', 'Servicio de trabajo social', '#f59e0b'),
  (5, 'Bienestar', 'Coordinación de bienestar', '#3b82f6')
ON CONFLICT (id) DO NOTHING;

-- Configuración del sistema
INSERT INTO system_config (key, value, description) VALUES
  ('max_pending_appointments', '2', 'Máximo de citas pendientes por aprendiz'),
  ('appointment_advance_days', '1', 'Días de anticipación mínima para agendar'),
  ('notification_retention_days', '90', 'Días que se conservan las notificaciones'),
  ('allow_self_registration', 'true', 'Permitir auto-registro de aprendices'),
  ('system_name', 'SENA Bienestar', 'Nombre del sistema'),
  ('system_version', '2.0.0', 'Versión del sistema')
ON CONFLICT (key) DO NOTHING;
