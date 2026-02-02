# Notification Enhancements - Setup Guide

This guide explains how to apply the new notification triggers and test them.

## What's New

1. **Task Creation Notifications** - Users are notified when new tasks are created
   - Team tasks: All team members notified (except creator)
   - Project tasks: All team members notified (except creator)
   - Personal tasks: Only the assigned owner is notified (if different from creator)

2. **Enhanced Task Completion Notifications** - Now shows WHO completed the task
   - Includes the name of the person who marked the task as complete

3. **Daily MVP Notifications** - Daily productivity summary at 6 AM IST
   - Hours worked yesterday
   - Tasks completed yesterday
   - Active tasks count
   - Weekly hours total

## Applying the Migration

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the contents of `supabase/migrations/006_notification_enhancements.sql`
5. Paste into the SQL editor
6. Click **Run** to execute the migration

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Navigate to project directory
cd "e:\Starshape app\StarshapeTeamManager"

# Apply the migration
supabase db push
```

## Testing the Features

### 1. Test Task Creation Notifications

```typescript
// In your app or test file
import { taskService } from './services/TaskService';
import { notificationService } from './services/NotificationService';

// Create a team task
const task = await taskService.createTask({
  title: 'Test Team Task',
  description: 'Testing notifications',
  type: 'team',
  priority: 'medium',
});

// Check notifications for other users
const notifications = await notificationService.getNotifications(otherUserId);
// Should see a notification about the new task
```

### 2. Test Task Completion Notifications

```typescript
// Complete a task
await taskService.completeTask(taskId);

// Check notifications
const notifications = await notificationService.getNotifications(ownerId);
// Should see a notification showing who completed the task
```

### 3. Test Daily MVP Notifications

#### Manual Trigger (for testing)

```typescript
// Manually trigger daily MVP notifications
const count = await notificationService.sendDailyMVPNotifications();
console.log(`Sent ${count} notifications`);

// Check your notifications
const notifications = await notificationService.getNotifications(userId);
// Should see a daily MVP notification with yesterday's stats
```

#### Using SQL (in Supabase Dashboard)

```sql
-- Manually trigger for testing
SELECT send_daily_mvp_notifications();

-- Check if pg_cron is enabled
SELECT * FROM cron.job;

-- View scheduled jobs (if pg_cron is available)
SELECT * FROM cron.job WHERE jobname = 'daily-mvp-notifications';
```

### 4. Check Scheduled Job Status

If pg_cron is available, the daily notifications are scheduled to run at 6:00 AM IST (00:30 UTC) automatically.

To verify:

```sql
-- Check if the job is scheduled
SELECT * FROM cron.job WHERE jobname = 'daily-mvp-notifications';

-- View job run history
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'daily-mvp-notifications')
ORDER BY start_time DESC
LIMIT 10;
```

## Application-Based Scheduling (Fallback)

If pg_cron is not available on your Supabase tier, you can implement application-based scheduling:

### Using React Native Background Tasks

1. Install required package:
```bash
npm install expo-task-manager expo-background-fetch
```

2. Set up background task in your app:

```typescript
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { notificationService } from './services/NotificationService';

const DAILY_MVP_TASK = 'daily-mvp-notifications';

// Define the background task
TaskManager.defineTask(DAILY_MVP_TASK, async () => {
  try {
    const now = new Date();
    // Check if it's 6 AM IST
    if (now.getHours() === 6 && now.getMinutes() < 15) {
      await notificationService.sendDailyMVPNotifications();
    }
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background task error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Register the background task
async function registerBackgroundTask() {
  await BackgroundFetch.registerTaskAsync(DAILY_MVP_TASK, {
    minimumInterval: 60 * 15, // 15 minutes
    stopOnTerminate: false,
    startOnBoot: true,
  });
}
```

## Troubleshooting

### pg_cron Not Available

If you see the notice "pg_cron extension not available", this means your Supabase tier doesn't support scheduled jobs. Use the application-based scheduling approach above.

### Notifications Not Appearing

1. Check if the triggers are installed:
```sql
SELECT * FROM pg_trigger WHERE tgname LIKE '%notification%';
```

2. Verify the functions exist:
```sql
SELECT proname FROM pg_proc WHERE proname LIKE '%notify%';
```

3. Check notification table:
```sql
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10;
```

### Testing with Specific Dates

You can test the MVP function with any date:

```sql
-- Test with a specific date
SELECT * FROM get_user_daily_mvp('user-id-here', '2026-01-31');

-- Send notifications for a specific date
SELECT send_daily_mvp_notifications('2026-01-31');
```

## Migration Rollback

If you need to rollback the migration:

```sql
-- Drop the new triggers
DROP TRIGGER IF EXISTS task_creation_notification ON public.tasks;
DROP TRIGGER IF EXISTS task_completion_notification ON public.tasks;

-- Drop the new functions
DROP FUNCTION IF EXISTS public.notify_task_creation();
DROP FUNCTION IF EXISTS public.notify_task_completion();
DROP FUNCTION IF EXISTS public.get_user_daily_mvp(UUID, DATE);
DROP FUNCTION IF EXISTS public.send_daily_mvp_notifications(DATE);

-- Remove scheduled job (if exists)
SELECT cron.unschedule('daily-mvp-notifications');

-- Restore old task completion trigger
-- (Copy from 003_helper_functions.sql)
```

## Next Steps

1. Apply the migration to your Supabase database
2. Test each notification type
3. Verify the daily MVP function works correctly
4. If pg_cron is not available, implement application-based scheduling
5. Monitor notification delivery in production
