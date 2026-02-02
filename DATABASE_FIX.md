# Database Setup Fix Guide

## Issue: Column "related_id" does not exist

This error occurs when the RLS policies are applied before the tables are created, or if the migrations weren't run in the correct order.

## Solution: Reset and Re-run Migrations

### Option 1: Using Supabase Dashboard (Recommended)

1. **Go to your Supabase project dashboard**
   - Navigate to https://supabase.com
   - Open your project

2. **Reset the database (if needed)**
   - Go to **Settings** → **Database**
   - Scroll down to **Database Settings**
   - Click **"Reset Database"** (⚠️ This will delete all data!)
   - Confirm the reset

3. **Run migrations in order**
   - Go to **SQL Editor**
   - Click **"New Query"**
   
   **Step 1: Run 001_initial_schema.sql**
   - Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
   - Paste into the SQL Editor
   - Click **"Run"**
   - Wait for success message
   
   **Step 2: Run 002_row_level_security.sql**
   - Click **"New Query"** again
   - Copy the entire contents of `supabase/migrations/002_row_level_security.sql`
   - Paste into the SQL Editor
   - Click **"Run"**
   - Wait for success message
   
   **Step 3: Run 003_helper_functions.sql**
   - Click **"New Query"** again
   - Copy the entire contents of `supabase/migrations/003_helper_functions.sql`
   - Paste into the SQL Editor
   - Click **"Run"**
   - Wait for success message

4. **Verify the setup**
   - Go to **Table Editor**
   - You should see these tables:
     - users
     - rules
     - work_sessions
     - tasks
     - comments
     - notifications
   - Click on **notifications** table
   - Verify that the `related_id` column exists

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link your project (replace with your project ID)
supabase link --project-ref your-project-id

# Reset the database (⚠️ This will delete all data!)
supabase db reset

# Or push migrations without reset
supabase db push
```

### Option 3: Manual SQL Execution

If you prefer to run SQL manually without resetting:

1. **Check if tables exist**
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```

2. **If notifications table exists but missing column**
   ```sql
   -- Check current columns
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'notifications';
   
   -- If related_id is missing, add it
   ALTER TABLE public.notifications 
   ADD COLUMN IF NOT EXISTS related_id UUID;
   ```

3. **Then run the RLS migration again**
   - Copy contents of `002_row_level_security.sql`
   - Run in SQL Editor

## After Fixing the Database

### 1. Create Test Users

Go to **Authentication** → **Users** in Supabase dashboard:

1. Click **"Add user"** → **"Create new user"**
2. Create an admin user:
   - Email: `admin@starshape.com`
   - Password: Choose a strong password
   - Auto Confirm User: ✓ (checked)

3. Set the user as admin:
   - Go to **Table Editor** → **users** table
   - Find the user you just created
   - Edit the `role` field to `'admin'`

4. Create a regular member user:
   - Repeat steps above but leave role as `'member'`

### 2. Verify Everything Works

1. **Restart your Expo development server**
   ```bash
   # Stop the current server (Ctrl+C)
   npm start
   ```

2. **Test the app**
   - Try logging in with your test user
   - The app should connect without errors

## Common Issues and Solutions

### Issue: "relation public.users does not exist"
**Solution**: The migrations weren't run. Follow Option 1 above to run all migrations.

### Issue: "permission denied for table users"
**Solution**: RLS policies are too restrictive. Check that you're using the correct Supabase key (anon key, not service_role key).

### Issue: "duplicate key value violates unique constraint"
**Solution**: You're trying to create a user that already exists. Use a different email or delete the existing user first.

### Issue: Still getting "related_id" error after running migrations
**Solution**: 
1. Make sure you ran migrations in the correct order (001, 002, 003)
2. Try resetting the database completely and running migrations again
3. Check for any error messages in the SQL Editor when running migrations

## Verification Checklist

After setup, verify:
- [ ] All 6 tables exist (users, rules, work_sessions, tasks, comments, notifications)
- [ ] notifications table has `related_id` column
- [ ] RLS is enabled on all tables
- [ ] At least one admin user exists
- [ ] App connects without errors
- [ ] Can log in with test user

## Need Help?

If you're still having issues:
1. Check the Supabase logs in the dashboard
2. Look for error messages in the SQL Editor
3. Verify your `.env` file has the correct credentials
4. Make sure you're using the `anon` key, not the `service_role` key
