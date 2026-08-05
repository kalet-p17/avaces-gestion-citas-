-- ============================================================
-- MIGRACIÓN: Corregir recursión infinita en RLS de profiles (bug 42P17)
-- Fecha: 2026-07-14
-- Problema: las políticas "Admins can view/update all profiles" usan
--   EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role_id = 1)
-- Al consultar profiles, PostgREST re-evalúa las políticas de profiles
-- dentro de la subquery -> recursión infinita -> HTTP 500.
-- Solución: función SECURITY DEFINER (bypasea RLS) para saber si el
-- usuario es admin, y reescribir las políticas sin auto-referencia.
-- ============================================================

-- 1. Función que indica si el usuario actual es SUPERADMIN (role_id = 1).
--    SECURITY DEFINER => se ejecuta con los permisos del creador y
--    DESACTIVA RLS sobre profiles, rompiendo la recursión.
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role_id = 1
  );
$$;

-- 2. Función que indica si el usuario actual es COORDINACION o SUPERADMIN
--    (roles 1 o 2). También SECURITY DEFINER para evitar recursión.
CREATE OR REPLACE FUNCTION public.is_coordination_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role_id IN (1, 2)
  );
$$;

-- 3. Función que indica si el usuario actual es PROFESIONAL
--    (roles 3, 4, 5). SECURITY DEFINER.
CREATE OR REPLACE FUNCTION public.is_professional()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role_id IN (3, 4, 5)
  );
$$;

-- 4. Quitar las políticas de profiles que causan la recursión.
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can insert profiles" ON public.profiles;

-- 5. Recrear las políticas admin usando las funciones SECURITY DEFINER
--    (ya no hay subquery auto-referenciada sobre profiles).
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_superadmin());

CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.is_superadmin());

CREATE POLICY "Superadmin can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.is_superadmin());

-- 6. Comentario de documentación
COMMENT ON FUNCTION public.is_superadmin() IS 'True si el usuario actual es SUPERADMIN. SECURITY DEFINER para evitar recursión en RLS de profiles.';
COMMENT ON FUNCTION public.is_coordination_or_admin() IS 'True si el usuario actual es COORDINACION o SUPERADMIN. SECURITY DEFINER.';
COMMENT ON FUNCTION public.is_professional() IS 'True si el usuario actual es PROFESIONAL (3,4,5). SECURITY DEFINER.';
