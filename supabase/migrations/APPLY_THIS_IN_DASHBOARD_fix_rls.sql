-- ============================================================
-- FIX RLS profiles - ERROR 500 (42P17 infinite recursion)
-- Pegar y ejecutar en: Supabase Dashboard > SQL Editor > New query
-- ============================================================

-- Funciones SECURITY DEFINER (bypasean RLS => rompen la recursión)
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role_id = 1);
$$;

CREATE OR REPLACE FUNCTION public.is_coordination_or_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role_id IN (1, 2));
$$;

CREATE OR REPLACE FUNCTION public.is_professional()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role_id IN (3, 4, 5));
$$;

-- Quitar políticas de profiles que se auto-referencian (causa del 500)
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin can insert profiles" ON public.profiles;

-- Recrear sin recursión (usan funciones SECURITY DEFINER)
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_superadmin());

CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.is_superadmin());

CREATE POLICY "Superadmin can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.is_superadmin());

-- Recargar caché de PostgREST
NOTIFY pgrst, 'reload schema';
