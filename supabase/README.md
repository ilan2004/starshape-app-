# Supabase Database Migrations

This directory contains SQL migration scripts for the Starshape Team Manager database schema.

## Migration Files

The migrations are numbered and should be executed in order:

1. **001_initial_schema.sql** - Creates all tables, indexes, and triggers
2. **002_row_level_security.sql** - Configures Row Level Security (RLS) policies
3. **003_helper_functions.sql** - Creates utility functions and notification triggers

## Database Schema Overview

### Tables

- **users** - User profiles extending Supabase Auth
- **rules** - Company rules and guidelines for the rulebook
- **work_sessions** - Time tracking work sessions
- **tasks** - Tasks (team, project, and personal)
- **comments** - Comments on tasks
- **notifications** - User notifications for various events

### Key Features

#### Automated Timestamps
- All tables with `updated_at` columns have triggers that automatically update the timestamp on row updates
- Tasks automatically set `completed_at` when status changes to 'completed'
- Work sessions automatically calculate `duration` when `end_time` is set

#### Row Level Security (RLS)
- All tables have RLS enabled for data access control
- Users can only view their own work sessions and personal tasks
- Team tasks are visible to all authenticated users
- Only admins can create, update, or delete rules
- Notifications are private to each user

#### Helper Functions
- `get_active_work_session(user_id)` - Get active work session for a user
- `get_daily_hours(user_id, date)` - Calculate daily work hours
- `get_weekly_hours(user_id, week_start)` - Calculate weekly work hours
- `get_team_work_status()` - Get work status for all team members
- `notify_all_team_members(...)` - Send notifications to all users
- `notify_user(...)` - Send notification to specific user
- `get_productivity_trends(user_id, weeks)` - Get productivity analytics

#### Automatic Notifications
Triggers automatically create notifications for:
- Task completions (team tasks notify all members)
- Task assignments (notify the assigned user)
- Rulebook updates (notify all team members)

## How to Apply Migrations

### Option 1: Using Supabase Dashboard (Recommended for Development)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of each migration file in order
4. Execute each migration by clicking "Run"

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed and initialized:

```bash
# Initialize Supabase in your project (if not already done)
supabase init

# Link to your remote project
supabase link --project-ref your-project-ref

# Apply migrations
supabase db push
```

### Option 3: Manual Execution via psql

If you have direct database access:

```bash
psql -h your-db-host -U postgres -d postgres -f supabase/migrations/001_initial_schema.sql
psql -h your-db-host -U postgres -d postgres -f supabase/migrations/002_row_level_security.sql
psql -h your-db-host -U postgres -d postgres -f supabase/migrations/003_helper_functions.sql
```

## Environment Setup

After applying migrations, ensure your `.env` file has the correct Supabase credentials:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Testing the Schema

After applying migrations, you can test the schema with these queries:

```sql
-- Check if all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Check if triggers exist
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';

-- Check if helper functions exist
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_type = 'FUNCTION';
```

## Initial Data Setup

After migrations, you may want to add some initial data:

```sql
-- Create an admin user (replace with actual auth user ID)
INSERT INTO public.users (id, email, name, role)
VALUES ('your-auth-user-id', 'admin@example.com', 'Admin User', 'admin');

-- Add some initial rules
INSERT INTO public.rules (title, content, category, created_by)
VALUES 
  ('Work Hours', 'Team members should work a minimum of 40 hours per week.', 'Time Management', 'your-auth-user-id'),
  ('Communication', 'All team communication should happen in designated channels.', 'Communication', 'your-auth-user-id');
```

## Rollback

If you need to rollback the migrations, you can drop all objects:

```sql
-- WARNING: This will delete all data!

-- Drop triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS task_completion_notification ON public.tasks;
DROP TRIGGER IF EXISTS task_assignment_notification ON public.tasks;
DROP TRIGGER IF EXISTS rulebook_update_notification ON public.rules;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.get_active_work_session(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.get_daily_hours(UUID, DATE) CASCADE;
DROP FUNCTION IF EXISTS public.get_weekly_hours(UUID, DATE) CASCADE;
DROP FUNCTION IF EXISTS public.get_team_work_status() CASCADE;
DROP FUNCTION IF EXISTS public.notify_all_team_members(TEXT, TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.notify_user(UUID, TEXT, TEXT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.notify_task_completion() CASCADE;
DROP FUNCTION IF EXISTS public.notify_task_assignment() CASCADE;
DROP FUNCTION IF EXISTS public.notify_rulebook_update() CASCADE;
DROP FUNCTION IF EXISTS public.get_productivity_trends(UUID, INTEGER) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.can_access_task(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS set_task_completed_at() CASCADE;
DROP FUNCTION IF EXISTS calculate_work_session_duration() CASCADE;

-- Drop tables (in reverse order of dependencies)
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.comments CASCADE;
DROP TABLE IF EXISTS public.tasks CASCADE;
DROP TABLE IF EXISTS public.work_sessions CASCADE;
DROP TABLE IF EXISTS public.rules CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
```

## Performance Considerations

The schema includes several indexes for optimal query performance:

- **Composite indexes** for common query patterns (e.g., `user_id + status`)
- **Partial indexes** for specific conditions (e.g., active work sessions)
- **Descending indexes** for time-based queries (e.g., `created_at DESC`)

Monitor query performance and add additional indexes as needed based on actual usage patterns.

## Security Notes

1. **RLS Policies**: All tables have RLS enabled. Ensure your application uses authenticated Supabase clients.
2. **Service Role**: Some operations (like creating notifications) may require the service role key.
3. **Admin Role**: Only users with `role = 'admin'` can manage rules.
4. **Personal Tasks**: Personal tasks are only visible to their creator.

## Troubleshooting

### Issue: Trigger not firing
- Check if the trigger exists: `SELECT * FROM pg_trigger WHERE tgname = 'trigger_name';`
- Verify the trigger function exists and has no errors
- Check trigger conditions (WHEN clause)

### Issue: RLS blocking queries
- Verify you're using an authenticated Supabase client
- Check if the user has the correct role
- Review RLS policies for the table

### Issue: Function not found
- Ensure migrations were applied in order
- Check function signature matches the call
- Verify schema is `public`

## Support

For issues or questions:
1. Check Supabase documentation: https://supabase.com/docs
2. Review the design document: `.kiro/specs/starshape-team-manager/design.md`
3. Check the requirements: `.kiro/specs/starshape-team-manager/requirements.md`
