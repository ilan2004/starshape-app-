# Debug Sign Up JSON Parse Error

## How to Debug

The code now includes extensive console logging. Follow these steps:

### 1. Check Your Terminal/Console
When you attempt to sign up, you should see detailed logs like:

```
[AuthService] Starting sign up process... { email: 'test@example.com', name: 'Test User' }
[AuthService] Supabase signUp response: { hasUser: true, hasSession: true, userId: 'xxx-xxx-xxx' }
[AuthService] Creating user profile in database...
[AuthService] User profile created, fetching...
[AuthService] Fetch user profile response: { hasData: true, error: null }
[AuthService] User profile fetched successfully, persisting session...
[AuthService] Sign up completed successfully
```

### 2. Look for Error Logs
If there's an error, you'll see:

```
[AuthService] Sign up error: Error: ...
[AuthService] Error details: { message: '...', stack: '...' }
[LoginScreen] Authentication error: ...
```

### 3. Common Issues and Their Logs

#### Issue: Email Confirmation Required
**Log Pattern:**
```
[AuthService] Email confirmation required
```
**Solution:** Disable email confirmation in Supabase Dashboard (Authentication → Providers → Email)

#### Issue: RLS Policy Blocking Insert
**Log Pattern:**
```
[AuthService] Failed to create user profile: { message: 'new row violates row-level security policy' }
```
**Solution:** Run migration `004_fix_user_signup_policy.sql`

#### Issue: User Already Exists
**Log Pattern:**
```
[AuthService] Sign up auth error: { message: 'User already registered' }
```
**Solution:** Use a different email or sign in instead

#### Issue: Network/Connection Error
**Log Pattern:**
```
[AuthService] Sign up error: Error: Request timeout
```
**Solution:** Check internet connection and Supabase URL in .env

#### Issue: Invalid Supabase Credentials
**Log Pattern:**
```
[AuthService] Sign up auth error: { message: 'Invalid API key' }
```
**Solution:** Verify EXPO_PUBLIC_SUPABASE_ANON_KEY in .env

### 4. Check Supabase Dashboard Logs

1. Go to your Supabase Dashboard
2. Click **Logs** in the left sidebar
3. Select **API Logs**
4. Look for POST requests to `/auth/v1/signup`
5. Check the response status and body

### 5. Verify Database Setup

Run this query in Supabase SQL Editor:

```sql
-- Check if users table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'users'
);

-- Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'users';

-- Should see: users_insert_own_or_admin policy
```

### 6. Test Supabase Connection

Add this test to your code temporarily:

```typescript
// In LoginScreen or AuthService
const testSupabaseConnection = async () => {
  try {
    console.log('[Test] Testing Supabase connection...');
    const { data, error } = await supabase.from('users').select('count').limit(1);
    console.log('[Test] Connection test result:', { data, error });
  } catch (err) {
    console.error('[Test] Connection test failed:', err);
  }
};
```

### 7. Check Environment Variables

Verify your `.env` file:

```bash
# In terminal
cd StarshapeTeamManager
cat .env
```

Should show:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 8. Restart Everything

Sometimes environment variables don't reload:

```bash
# Stop the dev server (Ctrl+C)
# Clear cache
npx expo start --clear

# Or
npm start -- --reset-cache
```

## What to Share for Help

If you still get the error, share these logs:

1. **Console output** from the terminal where you ran `npm start`
2. **Supabase API logs** from the dashboard
3. **RLS policy check** results from SQL Editor
4. **Environment variables** (hide the actual keys, just show they exist)

Example:
```
[AuthService] Starting sign up process... { email: 'test@example.com', name: 'Test' }
[AuthService] Supabase signUp response: { hasUser: true, hasSession: false, userId: 'xxx' }
[AuthService] Email confirmation required
```

## Quick Checklist

- [ ] Ran migration `004_fix_user_signup_policy.sql`
- [ ] Email confirmation is disabled (or you're okay with it being enabled)
- [ ] `.env` file has correct SUPABASE_URL and ANON_KEY
- [ ] Restarted the dev server after updating `.env`
- [ ] Checked Supabase Dashboard logs
- [ ] Verified RLS policies exist
- [ ] Checked console logs for detailed error messages

## Still Getting JSON Parse Error?

If you see "json parse error, unexpected end of input" but no other logs, it means:

1. **The error is happening before our code runs** - Check Supabase is responding
2. **Network issue** - Check internet connection
3. **Supabase is down** - Check https://status.supabase.com
4. **Wrong Supabase URL** - Verify the URL in `.env` is correct

Try this test:
```bash
# Test if Supabase is reachable
curl https://your-project.supabase.co/rest/v1/
```

Should return: `{"message":"The server is running"}`
