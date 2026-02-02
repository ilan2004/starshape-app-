import { createClient } from '@supabase/supabase-js';

// Mock the createClient function before importing the module
jest.mock('@supabase/supabase-js');
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

describe('Supabase Configuration', () => {
  let mockSupabaseClient: any;

  beforeAll(() => {
    // Set up the mock before any imports
    mockSupabaseClient = {
      auth: {
        getSession: jest.fn(),
      },
      from: jest.fn(),
      channel: jest.fn(),
    };
    
    (createClient as jest.Mock).mockReturnValue(mockSupabaseClient);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Configuration Check', () => {
    it('should check if Supabase is configured', () => {
      const { isSupabaseConfigured } = require('../supabase');
      const result = isSupabaseConfigured();
      expect(typeof result).toBe('boolean');
    });

    it('should return false when environment variables are not set', () => {
      const { isSupabaseConfigured } = require('../supabase');
      const result = isSupabaseConfigured();
      // In test environment, env vars are not set by default
      expect(result).toBe(false);
    });
  });

  describe('Retry Logic', () => {
    it('should execute query successfully on first attempt', async () => {
      const { executeWithRetry } = require('../supabase');

      const mockData = { id: '1', name: 'Test' };
      const queryFn = jest.fn().mockResolvedValue({
        data: mockData,
        error: null,
      });

      const result = await executeWithRetry(queryFn);

      expect(queryFn).toHaveBeenCalledTimes(1);
      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
    });

    it('should retry on network error', async () => {
      const { executeWithRetry } = require('../supabase');

      const mockData = { id: '1', name: 'Test' };
      const queryFn = jest
        .fn()
        .mockResolvedValueOnce({
          data: null,
          error: new Error('network error'),
        })
        .mockResolvedValueOnce({
          data: mockData,
          error: null,
        });

      const result = await executeWithRetry(queryFn, 3);

      expect(queryFn).toHaveBeenCalledTimes(2);
      expect(result.data).toEqual(mockData);
    });

    it('should not retry on non-retryable error', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockResolvedValue({
        data: null,
        error: new Error('validation error'),
      });

      const result = await executeWithRetry(queryFn, 3);

      expect(queryFn).toHaveBeenCalledTimes(1);
      expect(result.error).toBeDefined();
    });

    it('should return error after max retries', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockResolvedValue({
        data: null,
        error: new Error('timeout'),
      });

      const result = await executeWithRetry(queryFn, 3);

      expect(queryFn).toHaveBeenCalledTimes(3);
      expect(result.error).toBeDefined();
    });

    it('should handle exceptions during retry', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockRejectedValue(new Error('Connection failed'));

      const result = await executeWithRetry(queryFn, 2);

      expect(queryFn).toHaveBeenCalledTimes(2);
      expect(result.error).toBeDefined();
    });
  });

  describe('Utility Functions - Unit Tests', () => {
    it('should identify retryable network errors', async () => {
      const { executeWithRetry } = require('../supabase');

      // Test with a clearly retryable error
      const queryFn = jest
        .fn()
        .mockResolvedValueOnce({
          data: null,
          error: new Error('network error'),
        })
        .mockResolvedValueOnce({
          data: { success: true },
          error: null,
        });

      const result = await executeWithRetry(queryFn, 3);

      // Should retry and succeed on second attempt
      expect(queryFn).toHaveBeenCalledTimes(2);
      expect(result.data).toEqual({ success: true });
    });

    it('should not retry on validation errors', async () => {
      const { executeWithRetry } = require('../supabase');

      const nonRetryableErrors = [
        'validation failed',
        'invalid input',
        'permission denied',
      ];

      for (const errorMsg of nonRetryableErrors) {
        const queryFn = jest.fn().mockResolvedValue({
          data: null,
          error: new Error(errorMsg),
        });

        const result = await executeWithRetry(queryFn, 3);

        // Should not retry
        expect(queryFn).toHaveBeenCalledTimes(1);
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty error object', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockResolvedValue({
        data: { id: '1' },
        error: null,
      });

      const result = await executeWithRetry(queryFn);

      expect(result.data).toEqual({ id: '1' });
      expect(result.error).toBeNull();
    });

    it('should handle undefined error', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockResolvedValue({
        data: { id: '1' },
        error: undefined,
      });

      const result = await executeWithRetry(queryFn);

      expect(result.data).toEqual({ id: '1' });
    });

    it('should respect max retries parameter', async () => {
      const { executeWithRetry } = require('../supabase');

      const queryFn = jest.fn().mockResolvedValue({
        data: null,
        error: new Error('network error'),
      });

      // Test with 1 retry
      await executeWithRetry(queryFn, 1);
      expect(queryFn).toHaveBeenCalledTimes(1);

      queryFn.mockClear();
      
      // Test with 2 retries
      await executeWithRetry(queryFn, 2);
      expect(queryFn).toHaveBeenCalledTimes(2);
    }, 10000); // Increase timeout for this test
  });

  describe('Configuration Validation', () => {
    it('should export supabase client', () => {
      const { supabase } = require('../supabase');
      expect(supabase).toBeDefined();
      expect(supabase.auth).toBeDefined();
      expect(supabase.from).toBeDefined();
    });

    it('should export all utility functions', () => {
      const supabaseModule = require('../supabase');
      
      expect(supabaseModule.isSupabaseConfigured).toBeDefined();
      expect(supabaseModule.getCurrentSession).toBeDefined();
      expect(supabaseModule.getCurrentUser).toBeDefined();
      expect(supabaseModule.executeWithRetry).toBeDefined();
      expect(supabaseModule.safeInsert).toBeDefined();
      expect(supabaseModule.safeUpdate).toBeDefined();
      expect(supabaseModule.safeDelete).toBeDefined();
      expect(supabaseModule.safeQuery).toBeDefined();
      expect(supabaseModule.safeQuerySingle).toBeDefined();
      expect(supabaseModule.subscribeToTable).toBeDefined();
      expect(supabaseModule.checkConnectionHealth).toBeDefined();
      expect(supabaseModule.batchInsert).toBeDefined();
    });

    it('should have correct function signatures', () => {
      const supabaseModule = require('../supabase');
      
      // Check that functions are actually functions
      expect(typeof supabaseModule.isSupabaseConfigured).toBe('function');
      expect(typeof supabaseModule.getCurrentSession).toBe('function');
      expect(typeof supabaseModule.getCurrentUser).toBe('function');
      expect(typeof supabaseModule.executeWithRetry).toBe('function');
      expect(typeof supabaseModule.safeInsert).toBe('function');
      expect(typeof supabaseModule.safeUpdate).toBe('function');
      expect(typeof supabaseModule.safeDelete).toBe('function');
      expect(typeof supabaseModule.safeQuery).toBe('function');
      expect(typeof supabaseModule.safeQuerySingle).toBe('function');
      expect(typeof supabaseModule.subscribeToTable).toBe('function');
      expect(typeof supabaseModule.checkConnectionHealth).toBe('function');
      expect(typeof supabaseModule.batchInsert).toBe('function');
    });
  });

  describe('Supabase Client Configuration', () => {
    it('should create client instance', () => {
      const { supabase } = require('../supabase');
      
      // Verify the client was created with our mock
      expect(supabase).toBeDefined();
      expect(supabase).toBe(mockSupabaseClient);
    });

    it('should have auth, from, and channel methods', () => {
      const { supabase } = require('../supabase');
      
      expect(supabase.auth).toBeDefined();
      expect(supabase.from).toBeDefined();
      expect(supabase.channel).toBeDefined();
    });
  });
});
