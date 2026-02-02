-- Starshape Team Manager - Row Level Security (RLS) Policies
-- This migration configures RLS policies to enforce data access control

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USERS TABLE POLICIES
-- ============================================================================

-- All authenticated users can view all user profiles
CREATE POLICY "users_select_all"
  ON public.users
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Users can update their own profile
CREATE POLICY "users_update_own"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow users to insert their own profile during sign up
-- Also allow admins to insert new users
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

-- ============================================================================
-- RULES TABLE POLICIES
-- ============================================================================

-- All authenticated users can view rules
CREATE POLICY "rules_select_all"
  ON public.rules
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins can create rules
CREATE POLICY "rules_insert_admin"
  ON public.rules
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can update rules
CREATE POLICY "rules_update_admin"
  ON public.rules
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can delete rules
CREATE POLICY "rules_delete_admin"
  ON public.rules
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================================
-- WORK SESSIONS TABLE POLICIES
-- ============================================================================

-- Users can only view their own work sessions
CREATE POLICY "work_sessions_select_own"
  ON public.work_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can view all work sessions (for dashboard and analytics)
CREATE POLICY "work_sessions_select_admin"
  ON public.work_sessions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Users can create their own work sessions
CREATE POLICY "work_sessions_insert_own"
  ON public.work_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own work sessions
CREATE POLICY "work_sessions_update_own"
  ON public.work_sessions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own work sessions
CREATE POLICY "work_sessions_delete_own"
  ON public.work_sessions
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TASKS TABLE POLICIES
-- ============================================================================

-- Users can view team tasks (visible to all)
CREATE POLICY "tasks_select_team"
  ON public.tasks
  FOR SELECT
  USING (type = 'team');

-- Users can view project tasks (visible to all for now, can be refined later)
CREATE POLICY "tasks_select_project"
  ON public.tasks
  FOR SELECT
  USING (type = 'project');

-- Users can view their own personal tasks
CREATE POLICY "tasks_select_personal_own"
  ON public.tasks
  FOR SELECT
  USING (type = 'personal' AND created_by = auth.uid());

-- Users can view tasks they own
CREATE POLICY "tasks_select_owned"
  ON public.tasks
  FOR SELECT
  USING (owner_id = auth.uid());

-- Users can create tasks
CREATE POLICY "tasks_insert_authenticated"
  ON public.tasks
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    created_by = auth.uid()
  );

-- Users can update tasks they created
CREATE POLICY "tasks_update_creator"
  ON public.tasks
  FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

-- Users can update tasks they own
CREATE POLICY "tasks_update_owner"
  ON public.tasks
  FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Users can delete tasks they created
CREATE POLICY "tasks_delete_creator"
  ON public.tasks
  FOR DELETE
  USING (created_by = auth.uid());

-- ============================================================================
-- COMMENTS TABLE POLICIES
-- ============================================================================

-- Users can view comments on tasks they can see
-- This policy checks if the user has access to the parent task
CREATE POLICY "comments_select_accessible"
  ON public.comments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = comments.task_id
      AND (
        tasks.type = 'team' OR
        tasks.type = 'project' OR
        (tasks.type = 'personal' AND tasks.created_by = auth.uid()) OR
        tasks.owner_id = auth.uid()
      )
    )
  );

-- Users can create comments on tasks they can see
CREATE POLICY "comments_insert_accessible"
  ON public.comments
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = comments.task_id
      AND (
        tasks.type = 'team' OR
        tasks.type = 'project' OR
        (tasks.type = 'personal' AND tasks.created_by = auth.uid()) OR
        tasks.owner_id = auth.uid()
      )
    )
  );

-- Users can update their own comments
CREATE POLICY "comments_update_own"
  ON public.comments
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own comments
CREATE POLICY "comments_delete_own"
  ON public.comments
  FOR DELETE
  USING (user_id = auth.uid());

-- ============================================================================
-- NOTIFICATIONS TABLE POLICIES
-- ============================================================================

-- Users can only view their own notifications
CREATE POLICY "notifications_select_own"
  ON public.notifications
  FOR SELECT
  USING (user_id = auth.uid());

-- System/backend can create notifications for any user
-- In practice, this will be done via service role key or database functions
CREATE POLICY "notifications_insert_system"
  ON public.notifications
  FOR INSERT
  WITH CHECK (true);

-- Users can update their own notifications (e.g., marking as read)
CREATE POLICY "notifications_update_own"
  ON public.notifications
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own notifications
CREATE POLICY "notifications_delete_own"
  ON public.notifications
  FOR DELETE
  USING (user_id = auth.uid());

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================

-- Function to check if a user is an admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = user_id AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if a user can access a task
CREATE OR REPLACE FUNCTION public.can_access_task(user_id UUID, task_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.tasks
    WHERE id = task_id
    AND (
      type = 'team' OR
      type = 'project' OR
      (type = 'personal' AND created_by = user_id) OR
      owner_id = user_id
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- COMMENTS ON POLICIES
-- ============================================================================

COMMENT ON POLICY "users_select_all" ON public.users IS 'All authenticated users can view user profiles for team collaboration';
COMMENT ON POLICY "rules_select_all" ON public.rules IS 'All authenticated users can view company rules';
COMMENT ON POLICY "rules_insert_admin" ON public.rules IS 'Only admins can create new rules';
COMMENT ON POLICY "work_sessions_select_own" ON public.work_sessions IS 'Users can only view their own work sessions for privacy';
COMMENT ON POLICY "tasks_select_team" ON public.tasks IS 'Team tasks are visible to all team members';
COMMENT ON POLICY "tasks_select_personal_own" ON public.tasks IS 'Personal tasks are only visible to their creator';
COMMENT ON POLICY "comments_select_accessible" ON public.comments IS 'Users can view comments on tasks they have access to';
COMMENT ON POLICY "notifications_select_own" ON public.notifications IS 'Users can only view their own notifications';
