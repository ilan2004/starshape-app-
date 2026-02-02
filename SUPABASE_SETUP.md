# Supabase Setup Guide

This guide will help you set up Supabase for the Starshape Team Manager app.

## Prerequisites

- A Supabase account (sign up at https://supabase.com)
- Node.js and npm installed

## Step 1: Create a Supabase Project

1. Go to https://supabase.com and sign in
2. Click **"New Project"**
3. Fill in the project details:
   - **Name**: Starshape Team Manager
   - **Database Password**: Choose a strong password (save this!)
   - **Region**: Choose the closest region to your users
4. Click **"Create new project"** and wait for it to initialize (2-3 minutes)

## Step 2: Get Your API Credentials

1. In your Supabase project dashboard, go to **Settings** → **API**
2. You'll see two important values:
   - **Project URL**: Something like `https://xxxxxxxxxxxxx.supabase.co`
   - **anon/public key**: A long string starting with `eyJ...`

## Step 3: Configure Environment Variables

1. Open the `.env` file in the `StarshapeTeamManager` folder
2. Replace the placeholder values with your actual credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Important**: Never commit the `.env` file to git! It's already in `.gitignore`.

## Step 4: Configure Authentication Settings

**Important**: Configure email confirmation before running migrations.

1. In your Supabase project, go to **Authentication** → **Providers** → **Email**
2. Find the **"Confirm email"** setting:
   - **For Development**: **Disable** email confirmation for easier testing
     - Users can sign up and sign in immediately
   - **For Production**: **Enable** email confirmation for security
     - Users must verify their email before signing in
     - Configure email templates in **Authentication** → **Email Templates**
3. Click **"Save"** to apply changes

## Step 5: Run Database Migrations

You need to set up the database schema by running the SQL migrations:

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **"New Query"**
3. Copy and paste the contents of each migration file in order:
   - `supabase/migrations/001_initial_schema.sql` (or `001_initial_schema_fixed.sql`)
   - `supabase/migrations/002_row_level_security.sql`
   - `supabase/migrations/003_helper_functions.sql`
   - `supabase/migrations/004_fix_user_signup_policy.sql` (fixes sign up issue)
4. Click **"Run"** for each migration

Alternatively, you can use the Supabase CLI:

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-id

# Run migrations
supabase db push
```

## Step 6: Create Test Users

1. **Option A: Use Sign Up in the App** (Recommended)
   - Start your app: `npm start`
   - Click "Sign Up" on the login screen
   - Enter name, email, and password
   - If email confirmation is disabled, you'll be signed in immediately
   - If email confirmation is enabled, check your email and click the verification link

2. **Option B: Create Users in Supabase Dashboard**
   - In Supabase dashboard, go to **Authentication** → **Users**
   - Click **"Add user"** → **"Create new user"**
   - Enter email and password
   - The user will be created in auth, but you'll need to manually add them to the users table

To set a user as admin:
1. Go to **Table Editor** → **users** table
2. Find the user and edit their `role` field to `'admin'`

## Step 7: Test the Connection

1. Restart your Expo development server:
   ```bash
   npm start
   ```

2. The app should now connect to Supabase without errors

3. Try signing up with a new account or logging in with an existing user

## Troubleshooting

### Sign Up Issues

**Error: "json parse error, unexpected end of input"**
- Make sure you ran migration `004_fix_user_signup_policy.sql`
- Check that email confirmation is configured (see Step 4)
- Verify RLS policies allow user creation: Run this in SQL Editor:
  ```sql
  SELECT * FROM pg_policies WHERE tablename = 'users';
  ```
  You should see `users_insert_own_or_admin` policy

**Email confirmation not working**
- Check **Authentication** → **Email Templates** in Supabase
- Verify your email provider is configured
- Check spam folder
- For development, consider disabling email confirmation

### Error: "supabaseUrl is required"
- Make sure your `.env` file exists and has the correct values
- Restart the Expo development server after creating/updating `.env`
- Check that the environment variable names start with `EXPO_PUBLIC_`

### Error: "Invalid API key"
- Double-check you copied the **anon/public** key, not the service_role key
- Make sure there are no extra spaces or line breaks in the key

### Database connection errors
- Verify your database migrations ran successfully
- Check the Supabase dashboard for any error messages
- Ensure Row Level Security (RLS) policies are enabled

### Authentication errors
- Make sure you created test users in the Authentication section
- Verify the users table exists and has the correct schema
- Check that the user's role is set correctly ('admin' or 'member')

## Security Notes

- **Never** commit your `.env` file to version control
- **Never** share your `service_role` key (only use `anon` key in the app)
- The `anon` key is safe to use in client-side code
- Row Level Security (RLS) policies protect your data

## Next Steps

Once Supabase is configured:
1. Test the authentication flow
2. Create some test data (rules, tasks, work sessions)
3. Test real-time updates by opening the app on multiple devices
4. Review the RLS policies to ensure data security

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase React Native Guide](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
