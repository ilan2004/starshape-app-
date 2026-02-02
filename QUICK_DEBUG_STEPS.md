# Quick Debug Steps for Sign Up JSON Error

## Step 1: Test Your Supabase Connection

Run this command in the StarshapeTeamManager directory:

```bash
npm run test-connection
```

This will verify:
- ✅ Environment variables are set
- ✅ REST API is reachable
- ✅ Auth API is reachable
- ✅ Database is accessible

## Step 2: Check Your Terminal Logs

When you try to sign up, look for these logs in your terminal:

```
[AuthService] Starting sign up process...
[AuthService] Supabase signUp response: { ... }
```

If you don't see these logs, the error is happening before our code runs.

## Step 3: Common Fixes

### Fix 1: Run the Migration
```sql
-- In Supabase SQL Editor, run:
-- Copy contents of: supabase/migrations/004_fix_user_signup_policy.sql
```

### Fix 2: Disable Email Confirmation
1. Go to Supabase Dashboard
2. Authentication → Providers → Email
3. Disable "Confirm email"
4. Save

### Fix 3: Restart Dev Server
```bash
# Stop the server (Ctrl+C)
npm start -- --reset-cache
```

### Fix 4: Check .env File
```bash
# Make sure these are set:
EXPO_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
```

## Step 4: Share Logs

If still not working, share:

1. **Output from `npm run test-connection`**
2. **Console logs when you try to sign up** (look for `[AuthService]` and `[LoginScreen]` tags)
3. **Supabase Dashboard → Logs → API Logs** (filter for `/auth/v1/signup`)

## Expected Successful Flow

```
[LoginScreen] Attempting sign up...
[AuthService] Starting sign up process... { email: 'test@example.com', name: 'Test' }
[AuthService] Supabase signUp response: { hasUser: true, hasSession: true, userId: 'xxx' }
[AuthService] Creating user profile in database...
[AuthService] User profile created, fetching...
[AuthService] Fetch user profile response: { hasData: true, error: null }
[AuthService] User profile fetched successfully, persisting session...
[AuthService] Sign up completed successfully
[LoginScreen] Sign up successful
```

## Expected Error Flow (Email Confirmation)

```
[LoginScreen] Attempting sign up...
[AuthService] Starting sign up process... { email: 'test@example.com', name: 'Test' }
[AuthService] Supabase signUp response: { hasUser: true, hasSession: false, userId: 'xxx' }
[AuthService] Email confirmation required
[AuthService] Sign up error: Error: Please check your email to verify your account
[LoginScreen] Authentication error: Error: Please check your email to verify your account
```

This is NORMAL if email confirmation is enabled. Just disable it for development.
