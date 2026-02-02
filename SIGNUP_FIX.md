# Sign Up Fix Guide

## Issue
Sign up was failing with "json parse error, unexpected end of input" due to:
1. RLS policy blocking user profile creation during sign up
2. Potential email confirmation requirement in Supabase

## What Was Fixed

### 1. Updated RLS Policy
The old policy only allowed admins to create users, which blocked self-registration:
```sql
-- OLD (blocked sign up)
CREATE POLICY "users_insert_admin" ...
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'))
```

New policy allows users to create their own profile:
```sql
-- NEW (allows sign up)
CREATE POLICY "users_insert_own_or_admin" ...
  WITH CHECK (id = auth.uid() OR ...)
```

### 2. Improved Error Handling
Updated `AuthService.signUp()` to:
- Handle email confirmation requirement
- Store name in auth metadata as backup
- Provide clearer error messages

## How to Apply the Fix

### Step 1: Run the Migration
Apply the new migration to fix the RLS policy:

```bash
cd StarshapeTeamManager
npx supabase db push --db-url "your-database-url"
```

Or manually run the SQL in Supabase Dashboard:
1. Go to your Supabase project
2. Click "SQL Editor" in the left sidebar
3. Copy and paste the contents of `supabase/migrations/004_fix_user_signup_policy.sql`
4. Click "Run"

### Step 2: Check Email Confirmation Settings
The sign up might also fail if email confirmation is enabled:

1. Go to your Supabase Dashboard
2. Navigate to **Authentication** → **Providers** → **Email**
3. Check the **"Confirm email"** setting:
   - **If ENABLED**: Users must verify their email before signing in
     - They'll receive a confirmation email
     - They must click the link before they can sign in
   - **If DISABLED**: Users can sign up and sign in immediately

**Recommendation for Development**: Disable email confirmation for easier testing.

**For Production**: Enable email confirmation for security.

### Step 3: Test Sign Up
1. Restart your app: `npm start`
2. Click "Sign Up" on the login screen
3. Enter name, email, and password
4. Click "Sign Up"

**Expected Behavior**:
- **If email confirmation is disabled**: You should be signed in immediately
- **If email confirmation is enabled**: You'll see a message to check your email

## Troubleshooting

### Still Getting JSON Parse Error?
1. Check Supabase logs:
   - Go to Supabase Dashboard → Logs → API Logs
   - Look for errors during sign up

2. Verify the migration was applied:
   ```sql
   -- Run this in SQL Editor to check policies
   SELECT * FROM pg_policies WHERE tablename = 'users';
   ```
   You should see `users_insert_own_or_admin` policy.

3. Check your `.env` file has correct credentials:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

### Email Confirmation Issues?
If you enabled email confirmation but aren't receiving emails:
1. Check Supabase Dashboard → Authentication → Email Templates
2. Verify your email provider is configured
3. Check spam folder
4. For development, consider disabling email confirmation

### Creating First Admin User
After sign up works, you'll need to promote a user to admin:

```sql
-- Run in Supabase SQL Editor
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'your-email@example.com';
```

## Files Changed
- `src/services/AuthService.ts` - Improved signUp method
- `supabase/migrations/002_row_level_security.sql` - Updated policy (for reference)
- `supabase/migrations/004_fix_user_signup_policy.sql` - Migration to apply fix

## Next Steps
After sign up works:
1. Test creating rules (requires admin role)
2. Test time tracking
3. Create additional team members
