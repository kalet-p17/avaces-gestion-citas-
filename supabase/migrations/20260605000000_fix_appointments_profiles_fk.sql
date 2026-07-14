-- Migration: Fix FK constraints from auth.users to profiles
-- Date: 2026-06-05
-- Problem: appointments.user_id, appointments.professional_id, and audit_logs.user_id
--          referenced auth.users(id) instead of profiles(id), causing PostgREST error:
--          "Could not find a relationship between 'appointments' and 'profiles'"

-- 1. Drop old FK constraints that reference auth.users
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_user_id_fkey;
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_professional_id_fkey;
ALTER TABLE public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_user_id_fkey;

-- 2. Create new FK constraints pointing to profiles(id)
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_professional_id_fkey
  FOREIGN KEY (professional_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.audit_logs
  ADD CONSTRAINT audit_logs_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
