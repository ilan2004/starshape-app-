# 🔍 Debugging Sign Up JSON Error - START HERE

## Quick Start

### 1️⃣ Test Your Connection (30 seconds)

```bash
cd StarshapeTeamManager
npm run test-connection
```

**What this does:** Verifies your Supabase credentials are working.

**Expected output:**
```
✅ Environment variables found
✅ REST API is reachable
✅ Auth API is reachable
✅ Database is accessible
```

If you see ❌ errors, check:
- Your `.env` file has the correct SUPABASE_URL and ANON_KEY
- Your internet connection is working
- Supabase is not down: https://status.supabase.com

---

### 2️⃣ Try Sign Up and Watch the Logs

```bash
npm start
```

Then:
1. Click "Sign Up" in the app
2. Enter name, email, password
3. Click "Sign Up"
4. **WATCH YOUR TERMINAL** for logs

**You should see:**
```
[LoginScreen] Attempting sign up...
[AuthService] Starting sign up process... { email: '...', name: '...' }
[AuthService] Supabase signUp response: { ... }
```

---

### 3️⃣ What the Logs Tell You

#### ✅ Success
```
[AuthService] Sign up completed successfully
[LoginScreen] Sign up successful
```
**You're done!** Sign up is working.

#### ⚠️ Email Confirmation Required
```
[AuthService] Email confirmation required
```
**Fix:** Go to Supabase Dashboard → Authentication → Providers → Email → Disable "Confirm email"

#### ❌ RLS Policy Error
```
[AuthService] Failed to create user profile: new row violates row-level security policy
```
**Fix:** Run migration `004_fix_user_signup_policy.sql` in Supabase SQL Editor

#### ❌ No Logs at All
If you don't see `[AuthService]` logs, the error is before our code.
**Fix:** Check `npm run test-connection` output

---

### 4️⃣ Still Not Working?

Share these 3 things:

1. **Connection test output:**
   ```bash
   npm run test-connection
   ```

2. **Terminal logs** when you try to sign up (copy everything with `[AuthService]` or `[LoginScreen]`)

3. **Supabase Dashboard logs:**
   - Go to Supabase Dashboard
   - Click "Logs" → "API Logs"
   - Filter for `/auth/v1/signup`
   - Share the response

---

## Quick Fixes Checklist

- [ ] Ran `npm run test-connection` - all ✅
- [ ] Ran migration `004_fix_user_signup_policy.sql`
- [ ] Disabled email confirmation in Supabase
- [ ] Restarted dev server: `npm start -- --reset-cache`
- [ ] Checked `.env` file has correct credentials
- [ ] Checked terminal logs show `[AuthService]` messages

---

## More Help

- **Detailed debugging:** See `DEBUG_SIGNUP.md`
- **Quick reference:** See `QUICK_DEBUG_STEPS.md`
- **What changed:** See `DEBUGGING_ADDED.md`
