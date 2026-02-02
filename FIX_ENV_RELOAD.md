# Fix: Environment Variables Not Loading After Reload

## Problem
After the app reloads, you're seeing:
```
WARN  Supabase URL or Anon Key is missing
ERROR  [runtime not ready]: Error: supabaseUrl is required
```

This happens because Expo doesn't always reload environment variables when the app hot-reloads.

## Solution

### Option 1: Restart Expo with Cache Clear (Recommended)

1. **Stop the current Expo server** (press Ctrl+C in the terminal running Expo)

2. **Clear the cache and restart:**
   ```bash
   cd StarshapeTeamManager
   npx expo start -c
   ```

3. **Press 'r' to reload** the app once Expo starts

### Option 2: Quick Reload

If you don't want to restart Expo:

1. **In the Expo terminal, press:**
   - `r` - Reload the app
   - Or shake your device/emulator and select "Reload"

### Option 3: Force Environment Variable Reload

If the above doesn't work, try:

1. **Stop Expo** (Ctrl+C)

2. **Delete the .expo folder:**
   ```bash
   cd StarshapeTeamManager
   rmdir /s /q .expo
   ```

3. **Restart Expo:**
   ```bash
   npx expo start -c
   ```

## Verification

After restarting, you should see in the logs:
```
LOG  [LoginScreen] Attempting sign in...
```

And NOT see:
```
WARN  Supabase URL or Anon Key is missing
```

## Why This Happens

- Expo caches the JavaScript bundle
- Environment variables are bundled at build time
- Hot reload doesn't always rebuild the bundle with new env vars
- The `-c` flag clears the cache and forces a full rebuild

## Your .env File is Correct

Your `.env` file has the correct values:
```
EXPO_PUBLIC_SUPABASE_URL=https://ezvivteekniedfqsfbty.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

The issue is just that Expo needs to be restarted to pick them up.

## Next Time

To avoid this issue:
- Always restart Expo with `-c` flag after changing .env files
- Don't rely on hot reload for environment variable changes
- Keep the Expo dev server running and only reload the app (press 'r') for code changes
