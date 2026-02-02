-- Starshape Team Manager - Setup Script
-- Run this FIRST before any other migrations
-- This ensures the auth schema and UUID extension are ready

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Verify auth schema exists (it should be created by Supabase automatically)
-- If you get an error here, your Supabase project isn't fully initialized

-- Create a simple test to verify auth.users exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_tables 
        WHERE schemaname = 'auth' 
        AND tablename = 'users'
    ) THEN
        RAISE EXCEPTION 'auth.users table does not exist. Please ensure your Supabase project is fully initialized.';
    END IF;
END $$;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE 'Setup complete! You can now run 001_initial_schema.sql';
END $$;
