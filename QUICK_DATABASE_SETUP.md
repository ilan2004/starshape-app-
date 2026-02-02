# Quick Database Setup Guide

## The Problem
You're getting "relation public.users does not exist" because the migration references `auth.users` which might not be properly set up yet.

## The Solution - Run These Steps in Order

### Step 1: Verify Your Supabase Project is Ready

1. Go to your Supabase dashboard
2. Make sure your project is fully initialized (not still setting up)
3. Go to **Authentication** → **Users** 
   - You should see the Users page (even if empty)
   - This confirms auth.users table exists

### Step 2: Run the Fixed Schema Migration

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **"New Query"**
3. Copy the **ENTIRE** contents of `supabase/migrations/001_initial_schema_fixed.sql`
4. Paste it into the SQL Editor
5. Click **"Run"**
6. ✅ You should see "Initial schema created successfully!"

### Step 3: Run the RLS Migration

1. Click **"New Query"** (create a new query)
2. Copy the **ENTIRE** contents of `supabase/migrations/002_row_level_security.sql`
3. Paste it into the SQL Editor
4. Click **"Run"**
5. ✅ Wait for success

### Step 4: Run the Helper Functions Migration

1. Click **"New Query"** again
2. Copy the **ENTIRE** contents of `supabase/migrations/003_helper_functions.sql`
3. Paste it into the SQL Editor
4. Click **"Run"**
5. ✅ Wait for success

### Step 5: Verify Tables Were Created

1. Go to **Table Editor**
2. You should see these 6 tables:
   - ✅ users
   - ✅ rules
   - ✅ work_sessions
   - ✅ tasks
   - ✅ comments
   - ✅ notifications

### Step 6: Create Your First User

Since the users table is now created, you need to add users:

**Option A: Through Supabase Auth (Recommended)**

1. Go to **Authentication** → **Users**
2. Click **"Add user"** → **"Create new user"**
3. Enter:
   - Email: `admin@starshape.com`
   - Password: (choose a strong password)
   - ✓ Auto Confirm User
4. Click **"Create user"**
5. **IMPORTANT**: Copy the user's ID (you'll need it next)

**Option B: Manually insert into users table**

1. Go to **Table Editor** → **users**
2. Click **"Insert"** → **"Insert row"**
3. Fill in:
   - id: (paste the user ID from auth.users)
   - email: `admin@starshape.com`
   - name: `Admin User`
   - role: `admin`
4. Click **"Save"**

### Step 7: Link Auth User to Public User

If you created a user through Supabase Auth, you need to add them to the public.users table:

1. Go to **SQL Editor**
2. Run this query (replace the email with your user's email):

```sql
-- Get the user ID from auth.users
SELECT id, email FROM auth.users WHERE email = 'admin@starshape.com';

-- Insert into public.users (replace 'USER_ID_HERE' with the actual ID)
INSERT INTO public.users (id, email, name, role)
VALUES (
  'USER_ID_HERE',  -- Replace with actual user ID
  'admin@starshape.com',
  'Admin User',
  'admin'
)
ON CONFLICT (id) DO NOTHING;
```

### Step 8: Test the Connection

1. Make sure your `.env` file has the correct Supabase credentials
2. Restart your Expo development server:
   ```bash
   npm start
   ```
3. Try logging in with your test user

## Troubleshooting

### Still getting "relation does not exist" error?

**Check 1**: Verify tables were created
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

You should see: comments, notifications, rules, tasks, users, work_sessions

**Check 2**: Verify auth.users exists
```sql
SELECT COUNT(*) FROM auth.users;
```

If this fails, your Supabase project isn't fully initialized.

### Getting "permission denied" errors?

Make sure you're using the **anon** key in your `.env` file, not the service_role key.

### Can't create users?

1. Make sure RLS policies are set up (run 002_row_level_security.sql)
2. Try creating users through Supabase Auth first, then linking them to public.users

## Success Checklist

- [ ] All 6 tables exist in Table Editor
- [ ] At least one user exists in auth.users
- [ ] That user also exists in public.users with role='admin'
- [ ] App connects without "relation does not exist" errors
- [ ] Can log in with test user

## Still Having Issues?

If you're still stuck:

1. **Reset everything and start fresh**:
   - Go to **Settings** → **Database** → **Reset Database**
   - Run all 3 migrations again in order
   
2. **Check Supabase logs**:
   - Go to **Logs** → **Postgres Logs**
   - Look for any error messages

3. **Verify your Supabase project is on the free tier or higher**:
   - Some features require a paid plan
   - Check **Settings** → **Billing**
