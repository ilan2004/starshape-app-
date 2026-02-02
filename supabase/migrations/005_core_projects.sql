-- Starshape Team Manager - Core Projects table
-- Core projects group project tasks and have progress derived from completed tasks.

-- ============================================================================
-- CORE_PROJECTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.core_projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  deadline TIMESTAMPTZ,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);  

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_core_projects_created_by ON public.core_projects(created_by);
CREATE INDEX IF NOT EXISTS idx_core_projects_created_at ON public.core_projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_projects_deadline ON public.core_projects(deadline);

COMMENT ON TABLE public.core_projects IS 'Core projects that group project tasks; progress is derived from task completion.';

-- ============================================================================
-- FK FROM TASKS TO CORE_PROJECTS
-- ============================================================================
-- Clear any task.project_id that would not match a core_projects row (e.g. legacy data)
UPDATE public.tasks
SET project_id = NULL
WHERE project_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.core_projects WHERE id = tasks.project_id);

ALTER TABLE public.tasks
  DROP CONSTRAINT IF EXISTS tasks_project_id_fkey;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_project_id_fkey
  FOREIGN KEY (project_id) REFERENCES public.core_projects(id) ON DELETE SET NULL;

-- ============================================================================
-- RLS FOR CORE_PROJECTS
-- ============================================================================

ALTER TABLE public.core_projects ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view core projects
CREATE POLICY "core_projects_select_all"
  ON public.core_projects
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- All authenticated users can create core projects (dashboard/tasks add)
CREATE POLICY "core_projects_insert_authenticated"
  ON public.core_projects
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    (created_by = auth.uid() OR created_by IS NULL)
  );

-- Users can update core projects they created; admins can update any
CREATE POLICY "core_projects_update_own_or_admin"
  ON public.core_projects
  FOR UPDATE
  USING (
    created_by = auth.uid() OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (true);

-- Users can delete core projects they created; admins can delete any
CREATE POLICY "core_projects_delete_own_or_admin"
  ON public.core_projects
  FOR DELETE
  USING (
    created_by = auth.uid() OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );
