-- Starshape Team Manager - Helper Functions
-- This migration creates utility functions for common operations

-- ============================================================================
-- USER MANAGEMENT FUNCTIONS
-- ============================================================================

-- Function to create a user profile when a new auth user is created
-- This should be called by a trigger on auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'member')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create user profile on auth signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- WORK SESSION FUNCTIONS
-- ============================================================================

-- Function to get active work session for a user
CREATE OR REPLACE FUNCTION public.get_active_work_session(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  start_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT ws.id, ws.user_id, ws.start_time, ws.created_at
  FROM public.work_sessions ws
  WHERE ws.user_id = p_user_id
    AND ws.end_time IS NULL
  ORDER BY ws.start_time DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate daily work hours for a user
CREATE OR REPLACE FUNCTION public.get_daily_hours(p_user_id UUID, p_date DATE)
RETURNS NUMERIC AS $$
DECLARE
  total_minutes NUMERIC;
BEGIN
  SELECT COALESCE(SUM(duration), 0)
  INTO total_minutes
  FROM public.work_sessions
  WHERE user_id = p_user_id
    AND DATE(start_time) = p_date
    AND end_time IS NOT NULL;
  
  RETURN ROUND(total_minutes / 60.0, 2);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate weekly work hours for a user
CREATE OR REPLACE FUNCTION public.get_weekly_hours(p_user_id UUID, p_week_start DATE)
RETURNS NUMERIC AS $$
DECLARE
  total_minutes NUMERIC;
  week_end DATE;
BEGIN
  week_end := p_week_start + INTERVAL '7 days';
  
  SELECT COALESCE(SUM(duration), 0)
  INTO total_minutes
  FROM public.work_sessions
  WHERE user_id = p_user_id
    AND start_time >= p_week_start
    AND start_time < week_end
    AND end_time IS NOT NULL;
  
  RETURN ROUND(total_minutes / 60.0, 2);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get work status for all team members
CREATE OR REPLACE FUNCTION public.get_team_work_status()
RETURNS TABLE (
  user_id UUID,
  user_name TEXT,
  is_working BOOLEAN,
  current_session_start TIMESTAMPTZ,
  weekly_hours NUMERIC
) AS $$
DECLARE
  week_start DATE;
BEGIN
  -- Get start of current week (Monday)
  week_start := DATE_TRUNC('week', CURRENT_DATE);
  
  RETURN QUERY
  SELECT
    u.id,
    u.name,
    EXISTS (
      SELECT 1 FROM public.work_sessions ws
      WHERE ws.user_id = u.id AND ws.end_time IS NULL
    ) AS is_working,
    (
      SELECT ws.start_time
      FROM public.work_sessions ws
      WHERE ws.user_id = u.id AND ws.end_time IS NULL
      ORDER BY ws.start_time DESC
      LIMIT 1
    ) AS current_session_start,
    public.get_weekly_hours(u.id, week_start) AS weekly_hours
  FROM public.users u
  ORDER BY u.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TASK MANAGEMENT FUNCTIONS
-- ============================================================================

-- Function to get task counts by status
CREATE OR REPLACE FUNCTION public.get_task_counts()
RETURNS TABLE (
  task_type TEXT,
  status TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.type,
    t.status,
    COUNT(*)
  FROM public.tasks t
  WHERE t.type = 'team' OR t.owner_id = auth.uid() OR t.created_by = auth.uid()
  GROUP BY t.type, t.status;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get completed tasks count for current week
CREATE OR REPLACE FUNCTION public.get_weekly_completed_tasks(p_user_id UUID DEFAULT NULL)
RETURNS BIGINT AS $$
DECLARE
  week_start TIMESTAMPTZ;
  week_end TIMESTAMPTZ;
  task_count BIGINT;
BEGIN
  week_start := DATE_TRUNC('week', CURRENT_TIMESTAMP);
  week_end := week_start + INTERVAL '7 days';
  
  IF p_user_id IS NULL THEN
    -- Count all team tasks completed this week
    SELECT COUNT(*)
    INTO task_count
    FROM public.tasks
    WHERE status = 'completed'
      AND completed_at >= week_start
      AND completed_at < week_end
      AND type = 'team';
  ELSE
    -- Count tasks completed by specific user this week
    SELECT COUNT(*)
    INTO task_count
    FROM public.tasks
    WHERE status = 'completed'
      AND completed_at >= week_start
      AND completed_at < week_end
      AND (owner_id = p_user_id OR created_by = p_user_id);
  END IF;
  
  RETURN task_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- NOTIFICATION FUNCTIONS
-- ============================================================================

-- Function to create notification for all team members
CREATE OR REPLACE FUNCTION public.notify_all_team_members(
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_related_id UUID DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, related_id)
  SELECT id, p_type, p_title, p_message, p_related_id
  FROM public.users;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create notification for specific user
CREATE OR REPLACE FUNCTION public.notify_user(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_related_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, related_id)
  VALUES (p_user_id, p_type, p_title, p_message, p_related_id)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGER FUNCTIONS FOR NOTIFICATIONS
-- ============================================================================

-- Function to send notifications when a task is completed
CREATE OR REPLACE FUNCTION public.notify_task_completion()
RETURNS TRIGGER AS $$
DECLARE
  task_title TEXT;
  creator_name TEXT;
BEGIN
  -- Only proceed if task was just marked as completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    -- Get task title and creator name
    SELECT NEW.title INTO task_title;
    SELECT name INTO creator_name FROM public.users WHERE id = NEW.created_by;
    
    -- Notify based on task type
    IF NEW.type = 'team' THEN
      -- Notify all team members for team tasks
      PERFORM public.notify_all_team_members(
        'task_completed',
        'Team Task Completed',
        format('"%s" has been completed by %s', task_title, creator_name),
        NEW.id
      );
    ELSIF NEW.owner_id IS NOT NULL AND NEW.owner_id != NEW.created_by THEN
      -- Notify task owner if different from creator
      PERFORM public.notify_user(
        NEW.owner_id,
        'task_completed',
        'Task Completed',
        format('Your task "%s" has been completed', task_title),
        NEW.id
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to send notifications on task completion
CREATE TRIGGER task_completion_notification
  AFTER UPDATE ON public.tasks
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.notify_task_completion();

-- Function to send notifications when a task is assigned
CREATE OR REPLACE FUNCTION public.notify_task_assignment()
RETURNS TRIGGER AS $$
DECLARE
  task_title TEXT;
  assigner_name TEXT;
BEGIN
  -- Only proceed if owner was just assigned or changed
  IF NEW.owner_id IS NOT NULL AND (OLD.owner_id IS NULL OR OLD.owner_id != NEW.owner_id) THEN
    -- Don't notify if user assigned task to themselves
    IF NEW.owner_id != NEW.created_by THEN
      SELECT NEW.title INTO task_title;
      SELECT name INTO assigner_name FROM public.users WHERE id = NEW.created_by;
      
      PERFORM public.notify_user(
        NEW.owner_id,
        'task_assigned',
        'New Task Assigned',
        format('You have been assigned to "%s" by %s', task_title, assigner_name),
        NEW.id
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to send notifications on task assignment
CREATE TRIGGER task_assignment_notification
  AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  WHEN (NEW.owner_id IS NOT NULL)
  EXECUTE FUNCTION public.notify_task_assignment();

-- Function to send notifications when rulebook is updated
CREATE OR REPLACE FUNCTION public.notify_rulebook_update()
RETURNS TRIGGER AS $$
DECLARE
  rule_title TEXT;
  action_text TEXT;
BEGIN
  SELECT NEW.title INTO rule_title;
  
  IF TG_OP = 'INSERT' THEN
    action_text := 'added';
  ELSIF TG_OP = 'UPDATE' THEN
    action_text := 'updated';
  ELSIF TG_OP = 'DELETE' THEN
    action_text := 'removed';
    rule_title := OLD.title;
  END IF;
  
  PERFORM public.notify_all_team_members(
    'rulebook_updated',
    'Rulebook Updated',
    format('Rule "%s" has been %s', rule_title, action_text),
    COALESCE(NEW.id, OLD.id)
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to send notifications on rulebook changes
CREATE TRIGGER rulebook_update_notification
  AFTER INSERT OR UPDATE OR DELETE ON public.rules
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_rulebook_update();

-- ============================================================================
-- ANALYTICS FUNCTIONS
-- ============================================================================

-- Function to get productivity trends for a user
CREATE OR REPLACE FUNCTION public.get_productivity_trends(
  p_user_id UUID,
  p_weeks INTEGER DEFAULT 4
)
RETURNS TABLE (
  week_start DATE,
  hours_worked NUMERIC,
  tasks_completed BIGINT,
  average_daily_hours NUMERIC
) AS $$
DECLARE
  current_week_start DATE;
  i INTEGER;
BEGIN
  current_week_start := DATE_TRUNC('week', CURRENT_DATE);
  
  FOR i IN 0..(p_weeks - 1) LOOP
    week_start := current_week_start - (i * INTERVAL '7 days');
    hours_worked := public.get_weekly_hours(p_user_id, week_start);
    
    SELECT COUNT(*)
    INTO tasks_completed
    FROM public.tasks
    WHERE (owner_id = p_user_id OR created_by = p_user_id)
      AND status = 'completed'
      AND completed_at >= week_start
      AND completed_at < week_start + INTERVAL '7 days';
    
    average_daily_hours := ROUND(hours_worked / 7.0, 2);
    
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- COMMENTS ON FUNCTIONS
-- ============================================================================

COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically creates user profile when new auth user signs up';
COMMENT ON FUNCTION public.get_active_work_session(UUID) IS 'Returns the active work session for a user, if any';
COMMENT ON FUNCTION public.get_daily_hours(UUID, DATE) IS 'Calculates total work hours for a user on a specific date';
COMMENT ON FUNCTION public.get_weekly_hours(UUID, DATE) IS 'Calculates total work hours for a user in a week starting from given date';
COMMENT ON FUNCTION public.get_team_work_status() IS 'Returns work status for all team members including current session and weekly hours';
COMMENT ON FUNCTION public.notify_all_team_members(TEXT, TEXT, TEXT, UUID) IS 'Creates notifications for all team members';
COMMENT ON FUNCTION public.notify_user(UUID, TEXT, TEXT, TEXT, UUID) IS 'Creates a notification for a specific user';
COMMENT ON FUNCTION public.get_productivity_trends(UUID, INTEGER) IS 'Returns productivity trends for a user over specified number of weeks';
