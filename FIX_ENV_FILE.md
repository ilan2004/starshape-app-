# Fix Your .env File - IMPORTANT!

## The Issue
Your `.env` file has the wrong URL format. This is causing the JSON parse error.

## How to Fix (Manual Steps)

### Step 1: Open the .env file
Open `StarshapeTeamManager/.env` in your text editor (VS Code, Notepad++, etc.)

### Step 2: Replace the ENTIRE content with this:

```
EXPO_PUBLIC_SUPABASE_URL=https://ezvivteekniedfqsfbty.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6dml2dGVla25pZWRmcXNmYnR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2ODMwNTgsImV4cCI6MjA4NTI1OTA1OH0.4QquOsmSQe_moUuCjWQO2F2VCImS7XGtvCjIagas3Oc
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_API_TIMEOUT=10000
EXPO_PUBLIC_DAILY_THRESHOLD=8
EXPO_PUBLIC_WEEKLY_THRESHOLD=40
```

### Step 3: Save the file
Make sure to save it as plain text (not with any special encoding)

### Step 4: Verify
Run this command to verify:
```bash
npm run test-connection
```

You should see:
```
✅ Environment variables found
✅ REST API is reachable
✅ Auth API is reachable
```

### Step 5: Restart Dev Server
```bash
npm start -- --reset-cache
```

### Step 6: Try Sign Up
Now when you try to sign up, you should see detailed logs in your terminal like:
```
[LoginScreen] Attempting sign up...
[AuthService] Starting sign up process...
[AuthService] Supabase signUp response: ...
```

## Key Points

**WRONG URL (what you had):**
```
https://supabase.com/dashboard/project/ezvivteekniedfqsfbty
```
This is the dashboard website URL - it returns HTML, not JSON!

**CORRECT URL (what you need):**
```
https://ezvivteekniedfqsfbty.supabase.co
```
This is the API URL - it returns JSON data!

## After Fixing

Once the URL is correct:
1. Run migration `004_fix_user_signup_policy.sql` in Supabase SQL Editor
2. Disable email confirmation in Supabase (Authentication → Providers → Email)
3. Try signing up - it should work!

You'll see detailed logs showing exactly what's happening during sign up.
