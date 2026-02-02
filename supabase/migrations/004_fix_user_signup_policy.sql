-- Fix RLS policy to allow users to create their own profile during sign up
-- This migration updates the users_insert_admin policy to allow self-registration

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "users_insert_admin" ON public.users;

-- Create new policy that allows users to insert their own profile
-- Also allows admins to insert new users
CREATE POLICY "users_insert_own_or_admin"
  ON public.users
  FOR INSERT
  WITH CHECK (
    -- User can insert their own profile (id matches auth.uid())
    id = auth.uid()
    OR
    -- Or user is an admin
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

COMMENT ON POLICY "users_insert_own_or_admin" ON public.users IS 'Users can create their own profile during sign up, admins can create any user';
