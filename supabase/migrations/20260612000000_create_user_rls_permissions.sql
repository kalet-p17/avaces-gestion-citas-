-- ============================================================
-- MIGRACIÓN: Permisos para Edge Function create-user
-- Fecha: 2026-06-12
-- Descripción: Configurar permisos RLS para que la Edge Function
--              pueda crear usuarios y gestionar perfiles
-- ============================================================

-- 1. Habilitar RLS en roles y dependencies (si no está habilitado)
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE dependencies ENABLE ROW LEVEL SECURITY;

-- 2. Política para que todos los usuarios autenticados puedan leer roles
-- (necesario para el dropdown de selección de roles)
DROP POLICY IF EXISTS "Authenticated can read roles" ON roles;
CREATE POLICY "Authenticated can read roles" ON roles
  FOR SELECT USING (auth.role() = 'authenticated');

-- 3. Política para que todos los usuarios autenticados puedan leer dependencias
-- (necesario para el dropdown de selección de dependencias)
DROP POLICY IF EXISTS "Authenticated can read dependencies" ON dependencies;
CREATE POLICY "Authenticated can read dependencies" ON dependencies
  FOR SELECT USING (auth.role() = 'authenticated');

-- 4. Política para que los SUPERADMIN puedan actualizar perfiles
-- (la Edge Function usa service_role que bypasea RLS, pero esto es para el frontend)
DROP POLICY IF EXISTS "Superadmin can update all profiles" ON profiles;
CREATE POLICY "Superadmin can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role_id = 1
    )
  );

-- 5. Política para que los SUPERADMIN puedan insertar perfiles
-- (por si acaso se necesita crear perfiles directamente)
DROP POLICY IF EXISTS "Superadmin can insert profiles" ON profiles;
CREATE POLICY "Superadmin can insert profiles" ON profiles
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role_id = 1
    )
  );

-- 6. Política para que los SUPERADMIN puedan ver todos los perfiles
-- (ya existe, pero la aseguramos)
DROP POLICY IF EXISTS "Superadmin can view all profiles" ON profiles;
CREATE POLICY "Superadmin can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role_id = 1
    )
  );

-- 7. Asegurar que la tabla audit_logs permita inserciones desde funciones
-- (ya existe una política, pero la verificamos)
DROP POLICY IF EXISTS "System can insert audit logs" ON audit_logs;
CREATE POLICY "System can insert audit logs" ON audit_logs
  FOR INSERT WITH CHECK (true);

-- 8. Comentario en la función para documentación
COMMENT ON TABLE roles IS 'Roles del sistema - readable by all authenticated users';
COMMENT ON TABLE dependencies IS 'Dependencias del SENA - readable by all authenticated users';
