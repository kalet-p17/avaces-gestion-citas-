-- ============================================================
-- NUEVAS TABLAS: Chat, PQRS, Horarios, Firmas
-- ============================================================

-- =============================================
-- TABLA: chats (conversaciones)
-- =============================================
CREATE TABLE IF NOT EXISTS chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  apprentice_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  professional_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  dependency_id INTEGER REFERENCES dependencies(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open','closed','archived')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- TABLA: chat_messages
-- =============================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- TABLA: pqrs (Peticiones, Quejas, Reclamos, Solicitudes)
-- =============================================
CREATE TABLE IF NOT EXISTS pqrs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  dependency_id INTEGER REFERENCES dependencies(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('peticion','queja','reclamo','solicitud','felicitacion')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','in_review','resolved','closed')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low','medium','high','critical')),
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- TABLA: schedule_blocks (horarios de atención)
-- =============================================
CREATE TABLE IF NOT EXISTS schedule_blocks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  professional_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  dependency_id INTEGER NOT NULL REFERENCES dependencies(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- TABLA: attendance_firmas (firma digital de asistencia)
-- =============================================
CREATE TABLE IF NOT EXISTS attendance_firmas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  apprentice_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  firma_data TEXT NOT NULL,
  signed_at TIMESTAMPTZ DEFAULT now(),
  ip_address INET
);

-- =============================================
-- ÍNDICES PARA RENDIMIENTO
-- =============================================
CREATE INDEX IF NOT EXISTS idx_chats_apprentice ON chats(apprentice_id);
CREATE INDEX IF NOT EXISTS idx_chats_professional ON chats(professional_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_pqrs_user ON pqrs(user_id);
CREATE INDEX IF NOT EXISTS idx_pqrs_status ON pqrs(status);
CREATE INDEX IF NOT EXISTS idx_pqrs_category ON pqrs(category);
CREATE INDEX IF NOT EXISTS idx_schedule_blocks_professional ON schedule_blocks(professional_id);
CREATE INDEX IF NOT EXISTS idx_schedule_blocks_day ON schedule_blocks(day_of_week);
CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_professional_id ON appointments(professional_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- =============================================
-- RLS: Políticas de seguridad
-- =============================================

-- Chats
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE pqrs ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_firmas ENABLE ROW LEVEL SECURITY;

-- Chats: apprentices ven sus chats, profesionales ven chats asignados
CREATE POLICY "Users view own chats" ON chats
  FOR SELECT USING (
    auth.uid() = apprentice_id OR auth.uid() = professional_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2))
  );

CREATE POLICY "Create chats" ON chats
  FOR INSERT WITH CHECK (
    auth.uid() = apprentice_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2,3,4,5))
  );

CREATE POLICY "Update own chats" ON chats
  FOR UPDATE USING (
    auth.uid() = apprentice_id OR auth.uid() = professional_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2))
  );

-- Chat messages: participantes del chat
CREATE POLICY "Chat participants view messages" ON chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chats c
      WHERE c.id = chat_messages.chat_id
      AND (c.apprentice_id = auth.uid() OR c.professional_id = auth.uid()
           OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2)))
    )
  );

CREATE POLICY "Participants send messages" ON chat_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM chats c
      WHERE c.id = chat_messages.chat_id
      AND (c.apprentice_id = auth.uid() OR c.professional_id = auth.uid()
           OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2)))
    )
  );

CREATE POLICY "Participants mark read" ON chat_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM chats c
      WHERE c.id = chat_messages.chat_id
      AND (c.apprentice_id = auth.uid() OR c.professional_id = auth.uid())
    )
  );

-- PQRS: usuarios ven las suyas, profesionales/admin ven todas
CREATE POLICY "Users view own pqrs" ON pqrs
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2,3,4,5))
  );

CREATE POLICY "Users create pqrs" ON pqrs
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Professionals update pqrs" ON pqrs
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2,3,4,5))
  );

-- Schedule blocks: profesionales gestionan los suyos, admin ve todo
CREATE POLICY "View schedule blocks" ON schedule_blocks
  FOR SELECT USING (
    professional_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2))
  );

CREATE POLICY "Professionals manage schedules" ON schedule_blocks
  FOR ALL USING (
    professional_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2))
  );

-- Attendance firmas: apprentices firman, profesionales verifican
CREATE POLICY "View attendance firmas" ON attendance_firmas
  FOR SELECT USING (
    apprentice_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1,2,3,4,5))
  );

CREATE POLICY "Apprentices create firmas" ON attendance_firmas
  FOR INSERT WITH CHECK (apprentice_id = auth.uid());

-- =============================================
-- TRIGGERS: Auto-actualizar updated_at
-- =============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_chats_updated_at
  BEFORE UPDATE ON chats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_pqrs_updated_at
  BEFORE UPDATE ON pqrs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- TRIGGER: Auto-crear chat al crear appointment
-- =============================================
CREATE OR REPLACE FUNCTION auto_create_chat_on_appointment()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.professional_id IS NOT NULL THEN
    INSERT INTO chats (apprentice_id, professional_id, dependency_id)
    VALUES (NEW.user_id, NEW.professional_id, NEW.dependency_id)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_create_chat
  AFTER INSERT ON appointments
  FOR EACH ROW EXECUTE FUNCTION auto_create_chat_on_appointment();
