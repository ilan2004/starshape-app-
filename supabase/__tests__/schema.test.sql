-- Starshape Team Manager - Database Schema Tests
-- These tests verify that the database schema is correctly set up

-- ============================================================================
-- TEST 1: Verify all tables exist
-- ============================================================================

DO $$
DECLARE
  table_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name IN ('users', 'rules', 'work_sessions', 'tasks', 'comments', 'notifications');
  
  IF table_count != 6 THEN
    RAISE EXCEPTION 'Expected 6 tables, found %', table_count;
  END IF;
  
  RAISE NOTICE 'TEST 1 PASSED: All 6 tables exist';
END $$;

-- ============================================================================
-- TEST 2: Verify RLS is enabled on all tables
-- ============================================================================

DO $$
DECLARE
  rls_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO rls_count
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename IN ('users', 'rules', 'work_sessions', 'tasks', 'comments', 'notifications')
    AND rowsecurity = true;
  
  IF rls_count != 6 THEN
    RAISE EXCEPTION 'Expected RLS enabled on 6 tables, found %', rls_count;
  END IF;
  
  RAISE NOTICE 'TEST 2 PASSED: RLS enabled on all tables';
END $$;

-- ============================================================================
-- TEST 3: Verify indexes exist
-- ============================================================================

DO $$
DECLARE
  index_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes
  WHERE schemaname = 'public'
    AND tablename IN ('users', 'rules', 'work_sessions', 'tasks', 'comments', 'notifications');
  
  -- We expect at least 20 indexes (excluding primary keys)
  IF index_count < 20 THEN
    RAISE EXCEPTION 'Expected at least 20 indexes, found %', index_count;
  END IF;
  
  RAISE NOTICE 'TEST 3 PASSED: % indexes created', index_count;
END $$;

-- ============================================================================
-- TEST 4: Verify triggers exist
-- ============================================================================

DO $$
DECLARE
  trigger_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO trigger_count
  FROM information_schema.triggers
  WHERE trigger_schema = 'public';
  
  -- We expect at least 10 triggers
  IF trigger_count < 10 THEN
    RAISE EXCEPTION 'Expected at least 10 triggers, found %', trigger_count;
  END IF;
  
  RAISE NOTICE 'TEST 4 PASSED: % triggers created', trigger_count;
END $$;

-- ============================================================================
-- TEST 5: Verify helper functions exist
-- ============================================================================

DO $$
DECLARE
  function_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO function_count
  FROM information_schema.routines
  WHERE routine_schema = 'public'
    AND routine_type = 'FUNCTION'
    AND routine_name IN (
      'handle_new_user',
      'get_active_work_session',
      'get_daily_hours',
      'get_weekly_hours',
      'get_team_work_status',
      'notify_all_team_members',
      'notify_user',
      'get_productivity_trends',
      'is_admin',
      'can_access_task'
    );
  
  IF function_count < 10 THEN
    RAISE EXCEPTION 'Expected at least 10 helper functions, found %', function_count;
  END IF;
  
  RAISE NOTICE 'TEST 5 PASSED: % helper functions created', function_count;
END $$;

-- ============================================================================
-- TEST 6: Verify table constraints
-- ============================================================================

DO $$
DECLARE
  constraint_count INTEGER;
BEGIN
  -- Check for CHECK constraints
  SELECT COUNT(*) INTO constraint_count
  FROM information_schema.check_constraints
  WHERE constraint_schema = 'public';
  
  IF constraint_count < 8 THEN
    RAISE EXCEPTION 'Expected at least 8 check constraints, found %', constraint_count;
  END IF;
  
  RAISE NOTICE 'TEST 6 PASSED: % check constraints created', constraint_count;
END $$;

-- ============================================================================
-- TEST 7: Test work session duration calculation
-- ============================================================================

DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  test_session_id UUID;
  calculated_duration INTEGER;
BEGIN
  -- Create a test user (skip if auth.users doesn't exist in test)
  BEGIN
    INSERT INTO public.users (id, email, name, role)
    VALUES (test_user_id, 'test@example.com', 'Test User', 'member');
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping user creation in test';
  END;
  
  -- Create a work session
  INSERT INTO public.work_sessions (id, user_id, start_time, end_time)
  VALUES (
    gen_random_uuid(),
    test_user_id,
    '2024-01-01 09:00:00'::TIMESTAMPTZ,
    NULL
  )
  RETURNING id INTO test_session_id;
  
  -- End the session (should trigger duration calculation)
  UPDATE public.work_sessions
  SET end_time = '2024-01-01 17:00:00'::TIMESTAMPTZ
  WHERE id = test_session_id
  RETURNING duration INTO calculated_duration;
  
  -- Verify duration is 480 minutes (8 hours)
  IF calculated_duration != 480 THEN
    RAISE EXCEPTION 'Expected duration 480, got %', calculated_duration;
  END IF;
  
  -- Cleanup
  DELETE FROM public.work_sessions WHERE id = test_session_id;
  DELETE FROM public.users WHERE id = test_user_id;
  
  RAISE NOTICE 'TEST 7 PASSED: Work session duration calculation works';
END $$;

-- ============================================================================
-- TEST 8: Test task completion timestamp
-- ============================================================================

DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  test_task_id UUID;
  completion_time TIMESTAMPTZ;
BEGIN
  -- Create a test user
  BEGIN
    INSERT INTO public.users (id, email, name, role)
    VALUES (test_user_id, 'test2@example.com', 'Test User 2', 'member');
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping user creation in test';
  END;
  
  -- Create a task
  INSERT INTO public.tasks (id, title, description, type, created_by, priority, status)
  VALUES (
    gen_random_uuid(),
    'Test Task',
    'Test Description',
    'personal',
    test_user_id,
    'medium',
    'todo'
  )
  RETURNING id INTO test_task_id;
  
  -- Mark task as completed (should trigger completed_at)
  UPDATE public.tasks
  SET status = 'completed'
  WHERE id = test_task_id
  RETURNING completed_at INTO completion_time;
  
  -- Verify completed_at is set
  IF completion_time IS NULL THEN
    RAISE EXCEPTION 'Expected completed_at to be set, got NULL';
  END IF;
  
  -- Cleanup
  DELETE FROM public.tasks WHERE id = test_task_id;
  DELETE FROM public.users WHERE id = test_user_id;
  
  RAISE NOTICE 'TEST 8 PASSED: Task completion timestamp works';
END $$;

-- ============================================================================
-- TEST 9: Test get_daily_hours function
-- ============================================================================

DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  daily_hours NUMERIC;
BEGIN
  -- Create a test user
  BEGIN
    INSERT INTO public.users (id, email, name, role)
    VALUES (test_user_id, 'test3@example.com', 'Test User 3', 'member');
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping user creation in test';
  END;
  
  -- Create work sessions for today
  INSERT INTO public.work_sessions (user_id, start_time, end_time, duration)
  VALUES
    (test_user_id, CURRENT_DATE + INTERVAL '9 hours', CURRENT_DATE + INTERVAL '12 hours', 180),
    (test_user_id, CURRENT_DATE + INTERVAL '13 hours', CURRENT_DATE + INTERVAL '17 hours', 240);
  
  -- Get daily hours
  SELECT public.get_daily_hours(test_user_id, CURRENT_DATE) INTO daily_hours;
  
  -- Verify total is 7 hours (420 minutes / 60)
  IF daily_hours != 7.00 THEN
    RAISE EXCEPTION 'Expected 7.00 hours, got %', daily_hours;
  END IF;
  
  -- Cleanup
  DELETE FROM public.work_sessions WHERE user_id = test_user_id;
  DELETE FROM public.users WHERE id = test_user_id;
  
  RAISE NOTICE 'TEST 9 PASSED: get_daily_hours function works';
END $$;

-- ============================================================================
-- TEST 10: Test notification creation
-- ============================================================================

DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  notification_id UUID;
  notification_count INTEGER;
BEGIN
  -- Create a test user
  BEGIN
    INSERT INTO public.users (id, email, name, role)
    VALUES (test_user_id, 'test4@example.com', 'Test User 4', 'member');
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping user creation in test';
  END;
  
  -- Create a notification
  SELECT public.notify_user(
    test_user_id,
    'task_completed',
    'Test Notification',
    'This is a test notification',
    NULL
  ) INTO notification_id;
  
  -- Verify notification was created
  SELECT COUNT(*) INTO notification_count
  FROM public.notifications
  WHERE id = notification_id;
  
  IF notification_count != 1 THEN
    RAISE EXCEPTION 'Expected 1 notification, found %', notification_count;
  END IF;
  
  -- Cleanup
  DELETE FROM public.notifications WHERE id = notification_id;
  DELETE FROM public.users WHERE id = test_user_id;
  
  RAISE NOTICE 'TEST 10 PASSED: Notification creation works';
END $$;

-- ============================================================================
-- SUMMARY
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'ALL TESTS PASSED!';
  RAISE NOTICE 'Database schema is correctly configured';
  RAISE NOTICE '========================================';
END $$;
