-- Starshape Team Manager - Setup Verification Script
-- Run this to check if your Supabase project is ready for migrations

-- Check 1: Verify auth schema exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
        RAISE NOTICE '✓ auth schema exists';
    ELSE
        RAISE EXCEPTION '✗ auth schema does not exist - your Supabase project may not be fully initialized';
    END IF;
END $$;

-- Check 2: Verify auth.users table exists
DO $$ 
BEGIN
    IF EXISTS (
        SELECT FROM pg_tables 
        WHERE schemaname = 'auth' 
        AND tablename = 'users'
    ) THEN
        RAISE NOTICE '✓ auth.users table exists';
    ELSE
        RAISE EXCEPTION '✗ auth.users table does not exist - your Supabase project may not be fully initialized';
    END IF;
END $$;

-- Check 3: Verify UUID extension
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'uuid-ossp'
    ) THEN
        RAISE NOTICE '✓ uuid-ossp extension is installed';
    ELSE
        RAISE NOTICE '⚠ uuid-ossp extension not installed - will be installed during migration';
    END IF;
END $$;

-- Check 4: List existing public tables
DO $$ 
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables 
    WHERE table_schema = 'public';
    
    IF table_count > 0 THEN
        RAISE NOTICE '⚠ Found % existing tables in public schema', table_count;
        RAISE NOTICE 'Existing tables:';
    ELSE
        RAISE NOTICE '✓ No existing tables in public schema (clean slate)';
    END IF;
END $$;

-- List all public tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Final message
DO $$ 
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Setup verification complete!';
    RAISE NOTICE '';
    RAISE NOTICE 'If all checks passed, you can now run:';
    RAISE NOTICE '1. 001_initial_schema_fixed.sql';
    RAISE NOTICE '2. 002_row_level_security.sql';
    RAISE NOTICE '3. 003_helper_functions.sql';
    RAISE NOTICE '========================================';
END $$;
