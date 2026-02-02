# Debugging Features Added

## What Changed

I've added extensive logging to help diagnose the JSON parse error during sign up.

## New Features

### 1. Console Logging in AuthService
Every step of the sign up process now logs to the console:

```typescript
[AuthService] Starting sign up process... { email, name }
[AuthService] Supabase signUp response: { hasUser, hasSession, userId }
[AuthService] Creating user profile in database...
[AuthService] User profile created, fetching...
[AuthService] Fetch user profile response: { hasData, error }
[AuthService] User profile fetched successfully, persisting session...
[AuthService] Sign up completed successfully
```

If there's an error:
```typescript
[AuthService] Sign up error: Error: ...
[AuthService] Error details: { message, stack }
```

### 2. Console Logging in LoginScreen
The login screen now logs authentication attempts:

```typescript
[LoginScreen] Attempting sign up...
[LoginScreen] Sign up successful
// OR
[LoginScreen] Authentication error: ...
[LoginScreen] Error type: ...
[LoginScreen] Error details: { message, stack, raw }
```

### 3. Connection Test Script
Run `npm run test-connection` to verify:
- Environment variables are set
- Supabase REST API is reachable
- Supabase Auth API is reachable
- Database (users table) is accessible

### 4. Debug Documentation
- **DEBUG_SIGNUP.md** - Comprehensive debugging guide
- **QUICK_DEBUG_STEPS.md** - Quick reference for common issues
- **test-supabase-connection.js** - Connection test script

## How to Use

### Step 1: Run Connection Test
```bash
cd StarshapeTeamManager
npm run test-connection
```

This will tell you if your Supabase credentials are working.

### Step 2: Try Sign Up
1. Start your app: `npm start`
2. Click "Sign Up"
3. Enter name, email, password
4. Click "Sign Up"

### Step 3: Check Terminal Logs
Look for logs starting with `[AuthService]` and `[LoginScreen]` in your terminal.

Example of what you should see:
```
[LoginScreen] Attempting sign up...
[AuthService] Starting sign up process... { email: 'test@example.com', name: 'Test User' }
[AuthService] Supabase signUp response: { hasUser: true, hasSession: true, userId: 'abc-123' }
[AuthService] Creating user profile in database...
```

### Step 4: Share Logs
If you still get the JSON parse error, share:
1. Output from `npm run test-connection`
2. All console logs from your terminal (especially `[AuthService]` and `[LoginScreen]` logs)
3. Any error messages from the Alert dialog

## What to Look For

### Success Pattern
```
[AuthService] Starting sign up process...
[AuthService] Supabase signUp response: { hasUser: true, hasSession: true, ... }
[AuthService] Creating user profile in database...
[AuthService] User profile created, fetching...
[AuthService] Sign up completed successfully
```

### Email Confirmation Pattern (Normal if enabled)
```
[AuthService] Supabase signUp response: { hasUser: true, hasSession: false, ... }
[AuthService] Email confirmation required
```
**Fix**: Disable email confirmation in Supabase Dashboard

### RLS Policy Error Pattern
```
[AuthService] Failed to create user profile: { message: 'new row violates row-level security policy' }
```
**Fix**: Run migration `004_fix_user_signup_policy.sql`

### Network Error Pattern
```
[AuthService] Sign up error: Error: Request timeout
```
**Fix**: Check internet connection and Supabase URL

### No Logs at All
If you don't see ANY `[AuthService]` logs, the error is happening before our code runs.
**Fix**: Run `npm run test-connection` to verify Supabase credentials

## Files Modified

1. `src/services/AuthService.ts` - Added detailed logging
2. `src/screens/LoginScreen.tsx` - Added error logging
3. `package.json` - Added `test-connection` script
4. `test-supabase-connection.js` - New connection test script
5. `DEBUG_SIGNUP.md` - New debugging guide
6. `QUICK_DEBUG_STEPS.md` - New quick reference
7. `DEBUGGING_ADDED.md` - This file

## Next Steps

1. Run `npm run test-connection` to verify your setup
2. Try signing up and check the terminal logs
3. Share the logs if you still get the error

The logs will tell us exactly where the error is happening!
