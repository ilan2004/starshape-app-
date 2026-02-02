-- Starshape Team Manager - Notification Enhancements
-- This migration adds new notification triggers and scheduled jobs
-- Migration 006: Notification system enhancements

-- ============================================================================
-- TASK CREATION NOTIFICATIONS
-- ============================================================================

-- Function to send notifications when a new task is created
CREATE OR REPLACE FUNCTION public.notify_task_creation()
RETURNS TRIGGER AS $$
DECLARE
  task_title TEXT;
  creator_name TEXT;
  owner_name TEXT;
BEGIN
  -- Get task details
  SELECT NEW.title INTO task_title;
  SELECT name INTO creator_name FROM public.users WHERE id = NEW.created_by;
  
  -- Notify based on task type
  IF NEW.type = 'team' THEN
    -- Notify all team members except the creator
    INSERT INTO public.notifications (user_id, type, title, message, related_id)
    SELECT 
      id, 
      'task_created',
      'New Team Task',
      format('"%s" created a new team task: "%s"', creator_name, task_title),
      NEW.id
    FROM public.users
    WHERE id != NEW.created_by;
    
  ELSIF NEW.type = 'project' THEN
    -- Notify all team members except the creator (can be refined for project members)
    INSERT INTO public.notifications (user_id, type, title, message, related_id)
    SELECT 
      id, 
      'task_created',
      'New Project Task',
      format('"%s" created a new project task: "%s"', creator_name, task_title),
      NEW.id
    FROM public.users
    WHERE id != NEW.created_by;
    
  ELSIF NEW.type = 'personal' AND NEW.owner_id IS NOT NULL AND NEW.owner_id != NEW.created_by THEN
    -- Notify the assigned owner if it's a personal task assigned to someone else
    SELECT name INTO owner_name FROM public.users WHERE id = NEW.owner_id;
    PERFORM public.notify_user(
      NEW.owner_id,
      'task_created',
      'New Task Assigned',
      format('"%s" created a personal task for you: "%s"', creator_name, task_title),
      NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to send notifications on task creation
DROP TRIGGER IF EXISTS task_creation_notification ON public.tasks;
CREATE TRIGGER task_creation_notification
  AFTER INSERT ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_task_creation();

-- ============================================================================
-- ENHANCED TASK COMPLETION NOTIFICATIONS
-- ============================================================================

-- Drop the old trigger and function to replace with enhanced version
DROP TRIGGER IF EXISTS task_completion_notification ON public.tasks;
DROP FUNCTION IF EXISTS public.notify_task_completion();

-- Enhanced function to send notifications when a task is completed
-- Now includes who completed the task
CREATE OR REPLACE FUNCTION public.notify_task_completion()
RETURNS TRIGGER AS $$
DECLARE
  task_title TEXT;
  completer_name TEXT;
  completer_id UUID;
BEGIN
  -- Only proceed if task was just marked as completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Get task title and completer info
    SELECT NEW.title INTO task_title;
    
    -- Get the current user (who completed the task)
    completer_id := auth.uid();
    SELECT name INTO completer_name FROM public.users WHERE id = completer_id;
    
    -- If we can't get the current user, fall back to created_by
    IF completer_name IS NULL THEN
      completer_id := NEW.created_by;
      SELECT name INTO completer_name FROM public.users WHERE id = completer_id;
    END IF;
    
    -- Notify based on task type
    IF NEW.type = 'team' THEN
      -- Notify all team members except the completer
      INSERT INTO public.notifications (user_id, type, title, message, related_id)
      SELECT 
        id, 
        'task_completed',
        'Team Task Completed',
        format('"%s" completed the team task: "%s"', completer_name, task_title),
        NEW.id
      FROM public.users
      WHERE id != completer_id;
      
    ELSIF NEW.type = 'project' THEN
      -- Notify all team members except the completer (can be refined for project members)
      INSERT INTO public.notifications (user_id, type, title, message, related_id)
      SELECT 
        id, 
        'task_completed',
        'Project Task Completed',
        format('"%s" completed the project task: "%s"', completer_name, task_title),
        NEW.id
      FROM public.users
      WHERE id != completer_id;
      
    ELSIF NEW.owner_id IS NOT NULL AND NEW.owner_id != completer_id THEN
      -- Notify task owner if different from completer
      PERFORM public.notify_user(
        NEW.owner_id,
        'task_completed',
        'Your Task Completed',
        format('"%s" completed your task: "%s"', completer_name, task_title),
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

-- ============================================================================
-- DAILY MVP NOTIFICATIONS
-- ============================================================================

-- Function to calculate daily MVP data for a user
CREATE OR REPLACE FUNCTION public.get_user_daily_mvp(
  p_user_id UUID,
  p_date DATE DEFAULT CURRENT_DATE - INTERVAL '1 day'
)
RETURNS TABLE (
  hours_worked NUMERIC,
  tasks_completed BIGINT,
  active_tasks BIGINT,
  weekly_hours NUMERIC
) AS $$
DECLARE
  day_start TIMESTAMPTZ;
  day_end TIMESTAMPTZ;
  week_start DATE;
BEGIN
  -- Set date boundaries
  day_start := p_date::TIMESTAMPTZ;
  day_end := (p_date + INTERVAL '1 day')::TIMESTAMPTZ;
  week_start := DATE_TRUNC('week', p_date);
  
  RETURN QUERY
  SELECT
    -- Hours worked on the specified date
    COALESCE(
      ROUND(
        (SELECT SUM(duration) FROM public.work_sessions
         WHERE user_id = p_user_id
           AND start_time >= day_start
           AND start_time < day_end
           AND end_time IS NOT NULL
        ) / 60.0, 
        2
      ),
      0
    ) AS hours_worked,
    
    -- Tasks completed on the specified date
    (SELECT COUNT(*)
     FROM public.tasks
     WHERE (owner_id = p_user_id OR created_by = p_user_id)
       AND status = 'completed'
       AND completed_at >= day_start
       AND completed_at < day_end
    ) AS tasks_completed,
    
    -- Currently active tasks
    (SELECT COUNT(*)
     FROM public.tasks
     WHERE (owner_id = p_user_id OR created_by = p_user_id)
       AND status IN ('todo', 'in_progress')
    ) AS active_tasks,
    
    -- Weekly hours (current week)
    public.get_weekly_hours(p_user_id, week_start) AS weekly_hours;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to send daily MVP notifications to all users
CREATE OR REPLACE FUNCTION public.send_daily_mvp_notifications(
  p_date DATE DEFAULT CURRENT_DATE - INTERVAL '1 day'
)
RETURNS INTEGER AS $$
DECLARE
  user_record RECORD;
  mvp_data RECORD;
  notification_count INTEGER := 0;
  message_text TEXT;
BEGIN
  -- Loop through all users
  FOR user_record IN SELECT id, name FROM public.users LOOP
    -- Get MVP data for this user
    SELECT * INTO mvp_data FROM public.get_user_daily_mvp(user_record.id, p_date);
    
    -- Create notification message
    message_text := format(
      E'Yesterday''s Summary:\n📊 Hours Worked: %s\n✅ Tasks Completed: %s\n📋 Active Tasks: %s\n📈 Weekly Total: %s hours',
      COALESCE(mvp_data.hours_worked::TEXT, '0'),
      COALESCE(mvp_data.tasks_completed::TEXT, '0'),
      COALESCE(mvp_data.active_tasks::TEXT, '0'),
      COALESCE(mvp_data.weekly_hours::TEXT, '0')
    );
    
    -- Send notification
    PERFORM public.notify_user(
      user_record.id,
      'daily_mvp',
      'Daily Productivity Summary',
      message_text,
      NULL
    );
    
    notification_count := notification_count + 1;
  END LOOP;
  
  RETURN notification_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- SCHEDULED JOB SETUP (using pg_cron if available)
-- ============================================================================

-- Note: pg_cron may not be available on all Supabase tiers
-- If this fails, you'll need to use application-based scheduling

-- First, try to enable pg_cron extension
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron extension not available. You will need to use application-based scheduling for daily notifications.';
END $$;

-- Schedule daily MVP notifications at 6:00 AM IST (00:30 UTC)
-- Adjust the cron schedule based on your timezone
DO $$
BEGIN
  -- Remove existing job if it exists
  PERFORM cron.unschedule('daily-mvp-notifications');
EXCEPTION
  WHEN undefined_table THEN
    RAISE NOTICE 'pg_cron not available. Skipping job scheduling.';
  WHEN OTHERS THEN
    NULL; -- Job doesn't exist, continue
END $$;

DO $outer$
BEGIN
  -- Schedule the job to run at 00:30 UTC (6:00 AM IST)
  PERFORM cron.schedule(
    'daily-mvp-notifications',
    '30 0 * * *', -- 00:30 UTC = 6:00 AM IST
    $func$SELECT public.send_daily_mvp_notifications();$func$
  );
  RAISE NOTICE 'Daily MVP notifications scheduled successfully at 6:00 AM IST (00:30 UTC)';
EXCEPTION
  WHEN undefined_table THEN
    RAISE NOTICE 'pg_cron not available. Please use application-based scheduling.';
  WHEN OTHERS THEN
    RAISE NOTICE 'Failed to schedule job: %', SQLERRM;
END $outer$;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON FUNCTION public.notify_task_creation() IS 'Sends notifications when a new task is created';
COMMENT ON FUNCTION public.notify_task_completion() IS 'Sends notifications when a task is completed, including who completed it';
COMMENT ON FUNCTION public.get_user_daily_mvp(UUID, DATE) IS 'Calculates daily MVP metrics for a user';
COMMENT ON FUNCTION public.send_daily_mvp_notifications(DATE) IS 'Sends daily MVP notifications to all users';
