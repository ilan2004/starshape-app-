# 🔄 Restart Expo to Load New Environment Variables

## The Problem
Your `.env` file is now correct, but Expo only loads environment variables when it starts. Since you changed the `.env` file while the server was running, it's still using the old (missing) values.

## The Solution

### Step 1: Stop Expo Completely
In your terminal where Expo is running, press `Ctrl+C` to stop the dev server.

### Step 2: Clear Cache and Restart
Run this command to start Expo with a clean cache:

```bash
cd StarshapeTeamManager
npm start -- --clear
```

Or alternatively:
```bash
cd StarshapeTeamManager
npx expo start --clear
```

### Step 3: Verify Connection
Once Expo starts, open a NEW terminal and test the connection:

```bash
cd StarshapeTeamManager
node test-supabase-connection.js
```

You should see:
```
✅ Supabase connection successful!
✅ Database is accessible
```

### Step 4: Run the Migration
Now run the RLS policy fix in Supabase SQL Editor:

1. Go to https://supabase.com/dashboard/project/ezvivteekniedfqsfbty/sql/new
2. Copy and paste the contents of `supabase/migrations/004_fix_user_signup_policy.sql`
3. Click "Run"

### Step 5: Disable Email Confirmation
1. Go to https://supabase.com/dashboard/project/ezvivteekniedfqsfbty/auth/providers
2. Click on "Email" provider
3. Scroll down to "Confirm email"
4. Toggle it OFF (disable it)
5. Click "Save"

### Step 6: Test Sign Up
Now try signing up in the app. You should see detailed logs in the terminal showing:
- ✅ Starting sign up process
- ✅ Calling Supabase signUp
- ✅ Sign up successful
- ✅ Creating user profile
- ✅ Profile created successfully

## Why This Happens
Expo uses Metro bundler which caches environment variables at startup. When you change `.env`, Metro doesn't automatically reload those values. The `--clear` flag forces Metro to clear its cache and reload everything, including environment variables.

## Next Time
Whenever you change `.env` file, always restart Expo with `--clear` flag!
