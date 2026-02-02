# Database Schema Reference

Quick reference guide for the Starshape Team Manager database schema.

## Tables

### users
User profiles extending Supabase Auth.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, FK to auth.users | User ID from Supabase Auth |
| email | TEXT | UNIQUE, NOT NULL | User email address |
| name | TEXT | NOT NULL | User display name |
| role | TEXT | NOT NULL, DEFAULT 'member' | User role: 'admin' or 'member' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Account creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_users_email` on (email)
- `idx_users_role` on (role)

**RLS:** All authenticated users can view all profiles. Users can update their own profile.

---

### rules
Company rules and guidelines for the rulebook.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique rule identifier |
| title | TEXT | NOT NULL | Rule title |
| content | TEXT | NOT NULL | Rule content/description |
| category | TEXT | NOT NULL | Rule category for organization |
| created_by | UUID | FK to users(id) | User who created the rule |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_rules_created_by` on (created_by)
- `idx_rules_category` on (category)
- `idx_rules_created_at` on (created_at DESC)

**RLS:** All authenticated users can view. Only admins can create/update/delete.

---

### work_sessions
Time tracking work sessions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique session identifier |
| user_id | UUID | FK to users(id), NOT NULL | User who owns the session |
| start_time | TIMESTAMPTZ | NOT NULL | Session start time |
| end_time | TIMESTAMPTZ | NULL | Session end time (NULL = active) |
| duration | INTEGER | NULL | Duration in minutes (auto-calculated) |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |

**Constraints:**
- `valid_session_times`: end_time must be after start_time
- `valid_duration`: duration must be positive

**Indexes:**
- `idx_work_sessions_user_id` on (user_id)
- `idx_work_sessions_start_time` on (start_time DESC)
- `idx_work_sessions_end_time` on (end_time DESC)
- `idx_work_sessions_user_start` on (user_id, start_time DESC)
- `idx_work_sessions_active` on (user_id, end_time) WHERE end_time IS NULL

**RLS:** Users can only view/manage their own sessions. Admins can view all.

**Triggers:**
- Auto-calculates `duration` when `end_time` is set

---

### tasks
Tasks (team, project, and personal).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique task identifier |
| title | TEXT | NOT NULL | Task title |
| description | TEXT | NULL | Task description |
| type | TEXT | NOT NULL | 'team', 'project', or 'personal' |
| project_id | UUID | NULL | Project identifier (for project tasks) |
| owner_id | UUID | FK to users(id) | User assigned to the task |
| created_by | UUID | FK to users(id), NOT NULL | User who created the task |
| priority | TEXT | NOT NULL | 'urgent', 'high', 'medium', or 'low' |
| status | TEXT | NOT NULL, DEFAULT 'todo' | 'todo', 'in_progress', or 'completed' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |
| completed_at | TIMESTAMPTZ | NULL | Completion timestamp (auto-set) |

**Constraints:**
- `valid_completion`: completed_at must be set when status is 'completed'

**Indexes:**
- `idx_tasks_type` on (type)
- `idx_tasks_owner_id` on (owner_id)
- `idx_tasks_created_by` on (created_by)
- `idx_tasks_status` on (status)
- `idx_tasks_priority` on (priority)
- `idx_tasks_project_id` on (project_id)
- `idx_tasks_created_at` on (created_at DESC)
- `idx_tasks_completed_at` on (completed_at DESC)
- `idx_tasks_type_status` on (type, status)
- `idx_tasks_owner_status` on (owner_id, status)

**RLS:** 
- Team tasks: visible to all
- Project tasks: visible to all (can be refined)
- Personal tasks: only visible to creator
- Users can update tasks they created or own

**Triggers:**
- Auto-sets `completed_at` when status changes to 'completed'
- Sends notifications on completion and assignment

---

### comments
Comments on tasks.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique comment identifier |
| task_id | UUID | FK to tasks(id), NOT NULL | Task being commented on |
| user_id | UUID | FK to users(id), NOT NULL | User who wrote the comment |
| content | TEXT | NOT NULL | Comment content |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_comments_task_id` on (task_id)
- `idx_comments_user_id` on (user_id)
- `idx_comments_created_at` on (created_at DESC)

**RLS:** Users can view/create comments on tasks they have access to. Users can update/delete their own comments.

---

### notifications
User notifications for various events.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique notification identifier |
| user_id | UUID | FK to users(id), NOT NULL | User receiving the notification |
| type | TEXT | NOT NULL | Notification type (see below) |
| title | TEXT | NOT NULL | Notification title |
| message | TEXT | NOT NULL | Notification message |
| related_id | UUID | NULL | Related entity ID (task, rule, etc.) |
| read | BOOLEAN | DEFAULT FALSE | Whether notification has been read |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |

**Notification Types:**
- `task_completed` - Task was completed
- `task_assigned` - Task was assigned to user
- `rulebook_updated` - Rulebook was modified
- `weekly_report` - Weekly productivity report
- `threshold_warning` - Work hours below threshold

**Indexes:**
- `idx_notifications_user_id` on (user_id)
- `idx_notifications_read` on (read)
- `idx_notifications_type` on (type)
- `idx_notifications_created_at` on (created_at DESC)
- `idx_notifications_user_unread` on (user_id, read, created_at DESC)

**RLS:** Users can only view/manage their own notifications. System can create notifications for any user.

**Triggers:**
- Auto-created by task completion/assignment triggers
- Auto-created by rulebook update triggers

---

## Helper Functions

### User Management
- `handle_new_user()` - Auto-creates user profile on auth signup

### Work Sessions
- `get_active_work_session(user_id UUID)` - Get active session for user
- `get_daily_hours(user_id UUID, date DATE)` - Calculate daily work hours
- `get_weekly_hours(user_id UUID, week_start DATE)` - Calculate weekly work hours
- `get_team_work_status()` - Get work status for all team members

### Tasks
- `get_task_counts()` - Get task counts by type and status
- `get_weekly_completed_tasks(user_id UUID)` - Count completed tasks this week

### Notifications
- `notify_all_team_members(type, title, message, related_id)` - Notify all users
- `notify_user(user_id, type, title, message, related_id)` - Notify specific user

### Analytics
- `get_productivity_trends(user_id UUID, weeks INTEGER)` - Get productivity data

### Utility
- `is_admin(user_id UUID)` - Check if user is admin
- `can_access_task(user_id UUID, task_id UUID)` - Check task access

---

## Common Queries

### Get active work session for current user
```sql
SELECT * FROM get_active_work_session(auth.uid());
```

### Get today's work hours
```sql
SELECT get_daily_hours(auth.uid(), CURRENT_DATE);
```

### Get this week's work hours
```sql
SELECT get_weekly_hours(auth.uid(), DATE_TRUNC('week', CURRENT_DATE));
```

### Get team work status
```sql
SELECT * FROM get_team_work_status();
```

### Get my tasks
```sql
SELECT * FROM tasks
WHERE owner_id = auth.uid() OR created_by = auth.uid()
ORDER BY created_at DESC;
```

### Get team tasks
```sql
SELECT * FROM tasks
WHERE type = 'team'
ORDER BY priority, created_at DESC;
```

### Get unread notifications
```sql
SELECT * FROM notifications
WHERE user_id = auth.uid() AND read = FALSE
ORDER BY created_at DESC;
```

### Mark all notifications as read
```sql
UPDATE notifications
SET read = TRUE
WHERE user_id = auth.uid() AND read = FALSE;
```

### Get productivity trends (last 4 weeks)
```sql
SELECT * FROM get_productivity_trends(auth.uid(), 4);
```

---

## Data Access Patterns

### Task Visibility Rules
1. **Team tasks** (`type = 'team'`): Visible to all authenticated users
2. **Project tasks** (`type = 'project'`): Visible to all authenticated users
3. **Personal tasks** (`type = 'personal'`): Only visible to creator
4. **Owned tasks**: Visible to the assigned owner

### Work Session Privacy
- Users can only view their own work sessions
- Admins can view all work sessions (for dashboard/analytics)

### Notification Privacy
- Users can only view their own notifications
- System (via service role) can create notifications for any user

### Rule Access
- All authenticated users can view rules
- Only admins can create, update, or delete rules

---

## Performance Tips

1. **Use composite indexes** for queries filtering by multiple columns
2. **Use partial indexes** for queries with WHERE clauses (e.g., active sessions)
3. **Batch notifications** using `notify_all_team_members()` instead of individual inserts
4. **Cache frequently accessed data** (rules, user profiles) in the application
5. **Use real-time subscriptions** for live updates instead of polling

---

## Migration Order

Always apply migrations in this order:
1. `001_initial_schema.sql` - Tables, indexes, triggers
2. `002_row_level_security.sql` - RLS policies
3. `003_helper_functions.sql` - Utility functions

---

## Backup and Restore

### Backup
```bash
pg_dump -h your-host -U postgres -d postgres --schema=public > backup.sql
```

### Restore
```bash
psql -h your-host -U postgres -d postgres < backup.sql
```
