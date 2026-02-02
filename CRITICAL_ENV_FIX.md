# CRITICAL: Environment Variables Not Loading

## The Problem

The app is showing "App entry not found" and "supabaseUrl is required" because:

1. **Expo's environment variable system changed** - `process.env` doesn't work the same way in Expo SDK 54
2. **The .env file needs to be loaded differently** in React Native/Expo

## The Solution

We need to use Expo's Constants API to access environment variables properly.

### Step 1: Install expo-constants (if not already installed)

```bash
cd StarshapeTeamManager
npx expo install expo-constants
```

### Step 2: Update the supabase config

The config file needs to use `Constants.expoConfig.extra` instead of `process.env`.

I'll update the file now...
