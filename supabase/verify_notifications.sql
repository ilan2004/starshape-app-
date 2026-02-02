-- Quick verification script for notification system
-- Run these queries in Supabase SQL Editor to verify everything is set up

-- 1. Check if all triggers are installed
SELECT 
  tgname AS trigger_name,
  tgrelid::regclass AS table_name,
  tgenabled AS enabled
FROM pg_trigger 
WHERE tgname LIKE '%notification%'
ORDER BY tgname;

-- 2. Check if all functions exist
SELECT 
  proname AS function_name,
  pg_get_function_arguments(oid) AS arguments
FROM pg_proc 
WHERE proname IN (
  'notify_task_creation',
  'notify_task_completion',
  'get_user_daily_mvp',
  'send_daily_mvp_notifications'
)
ORDER BY proname;

-- 3. Check if pg_cron is available and job is scheduled
SELECT 
  jobid,
  jobname,
  schedule,
  command,
  active
FROM cron.job 
WHERE jobname = 'daily-mvp-notifications';
-- If this returns an error, pg_cron is not available (use app-based scheduling)

-- 4. Test the daily MVP function manually (for yesterday)
-- This will send notifications to all users
SELECT send_daily_mvp_notifications();

-- 5. Check recent notifications
SELECT 
  n.id,
  u.name AS user_name,
  n.type,
  n.title,
  n.message,
  n.read,
  n.created_at
FROM notifications n
JOIN users u ON n.user_id = u.id
ORDER BY n.created_at DESC
LIMIT 10;
