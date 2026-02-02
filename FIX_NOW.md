# ✅ Fix Sign Up Issue - Do This Now

Your `.env` file is correct! The issue is that Expo needs to be restarted to load the new values.

## Quick Fix (5 minutes)

### 1️⃣ Stop Expo (in your terminal)
Press `Ctrl+C` to stop the dev server

### 2️⃣ Clear Cache and Restart
```bash
cd StarshapeTeamManager
npm start -- --clear
```

Wait for Expo to fully start (you'll see QR code)

### 3️⃣ Verify Connection (open NEW terminal)
```bash
cd StarshapeTeamManager
node test-supabase-connection.js
```

Should see: ✅ Supabase connection successful!

### 4️⃣ Run Migration in Supabase
1. Open: https://supabase.com/dashboard/project/ezvivteekniedfqsfbty/sql/new
2. Copy ALL text from: `supabase/migrations/004_fix_user_signup_policy.sql`
3. Paste into SQL Editor
4. Click "Run"

### 5️⃣ Disable Email Confirmation
1. Open: https://supabase.com/dashboard/project/ezvivteekniedfqsfbty/auth/providers
2. Click "Email" provider
3. Find "Confirm email" toggle
4. Turn it OFF
5. Click "Save"

### 6️⃣ Test Sign Up
Now try signing up in the app. Watch the terminal for detailed logs showing each step.

## What You'll See in Terminal
```
✅ Starting sign up process
✅ Calling Supabase signUp
✅ Sign up successful
✅ Creating user profile
✅ Profile created successfully
```

## If It Still Fails
Check the terminal logs - they now show exactly where the error occurs. Share those logs and we'll fix it!

---

**Why this works:** Expo caches environment variables at startup. Restarting with `--clear` forces it to reload the new `.env` values.
