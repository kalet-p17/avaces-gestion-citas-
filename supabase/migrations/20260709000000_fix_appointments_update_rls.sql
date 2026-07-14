-- Fix: RLS policy for appointments UPDATE now includes professionals by dependency
-- The original policy only allowed: owner, professional_id, admin/coord
-- Now also allows: professionals in the same dependency as the appointment

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Users can update own appointments" ON appointments;

-- Create the new policy with dependency-based access (matching SELECT policy)
CREATE POLICY "Users can update own appointments" ON appointments
  FOR UPDATE USING (
    -- El usuario dueño de la cita
    auth.uid() = user_id
    -- El profesional asignado a la cita
    OR auth.uid() = professional_id
    -- Admin (role_id=1) o Coordinación (role_id=2)
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id IN (1, 2))
    -- Profesionales de la misma dependencia (PSICOLOGIA, ENFERMERIA, TRABAJO_SOCIAL)
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role_id IN (3, 4, 5)
      AND p.dependency_id = appointments.dependency_id
    )
  );
