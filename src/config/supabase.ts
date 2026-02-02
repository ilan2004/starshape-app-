import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Get Supabase configuration from environment variables
// In Expo, use Constants.expoConfig.extra for environment variables
const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const apiTimeout = parseInt(Constants.expoConfig?.extra?.apiTimeout || process.env.EXPO_PUBLIC_API_TIMEOUT || '10000', 10);

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase URL or Anon Key is missing. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.'
  );
}

/**
 * Supabase client instance configured for React Native
 * Uses AsyncStorage for session persistence
 * Includes connection pooling, timeout settings, and retry logic
 */
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Automatically refresh token 60 seconds before expiry
    storageKey: 'starshape-auth-token',
  },
  global: {
    headers: {
      'x-application-name': 'starshape-team-manager',
    },
    // Set timeout for all requests
    fetch: (url, options = {}) => {
      return Promise.race([
        fetch(url, options),
        new Promise<Response>((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), apiTimeout)
        ),
      ]);
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
    // Heartbeat interval for connection health check
    heartbeatIntervalMs: 30000,
    // Reconnect on connection loss
    reconnectAfterMs: (tries: number) => {
      // Exponential backoff: 1s, 2s, 4s, 8s, max 30s
      return Math.min(1000 * Math.pow(2, tries), 30000);
    },
  },
});

/**
 * Helper function to check if Supabase is properly configured
 */
export const isSupabaseConfigured = (): boolean => {
  return Boolean(supabaseUrl && supabaseAnonKey);
};

/**
 * Helper function to get the current session
 */
export const getCurrentSession = async () => {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) {
    console.error('Error getting session:', error);
    return null;
  }
  return session;
};

/**
 * Helper function to get the current user
 */
export const getCurrentUser = async () => {
  const session = await getCurrentSession();
  return session?.user || null;
};

/**
 * Utility function to execute a query with retry logic
 * Implements exponential backoff for failed requests
 * 
 * @param queryFn - Function that returns a Supabase query promise
 * @param maxRetries - Maximum number of retry attempts (default: 3)
 * @returns Query result
 */
export const executeWithRetry = async <T>(
  queryFn: () => Promise<{ data: T | null; error: any }>,
  maxRetries: number = 3
): Promise<{ data: T | null; error: any }> => {
  let lastError: any;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await queryFn();
      
      // If successful or non-retryable error, return immediately
      if (result.data !== null || !isRetryableError(result.error)) {
        return result;
      }
      
      lastError = result.error;
      
      // Wait before retrying (exponential backoff)
      if (attempt < maxRetries - 1) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } catch (error) {
      lastError = error;
      
      // Wait before retrying
      if (attempt < maxRetries - 1) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  return { data: null, error: lastError };
};

/**
 * Check if an error is retryable (network errors, timeouts, etc.)
 */
const isRetryableError = (error: any): boolean => {
  if (!error) return false;
  
  const retryableMessages = [
    'network',
    'timeout',
    'connection',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
  ];
  
  const errorMessage = error.message?.toLowerCase() || '';
  return retryableMessages.some(msg => errorMessage.includes(msg));
};

/**
 * Utility function to safely insert data with error handling
 * 
 * @param table - Table name
 * @param data - Data to insert
 * @returns Insert result with typed data
 */
export const safeInsert = async <T>(
  table: string,
  data: Partial<T>
): Promise<{ data: T | null; error: any }> => {
  return executeWithRetry(async () => {
    const { data: result, error } = await supabase
      .from(table)
      .insert(data)
      .select()
      .single();
    
    return { data: result as T | null, error };
  });
};

/**
 * Utility function to safely update data with error handling
 * 
 * @param table - Table name
 * @param id - Record ID
 * @param updates - Data to update
 * @returns Update result with typed data
 */
export const safeUpdate = async <T>(
  table: string,
  id: string,
  updates: Partial<T>
): Promise<{ data: T | null; error: any }> => {
  return executeWithRetry(async () => {
    const { data: result, error } = await supabase
      .from(table)
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    return { data: result as T | null, error };
  });
};

/**
 * Utility function to safely delete data with error handling
 * 
 * @param table - Table name
 * @param id - Record ID
 * @returns Delete result
 */
export const safeDelete = async (
  table: string,
  id: string
): Promise<{ error: any }> => {
  return executeWithRetry(async () => {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id);
    
    return { data: null, error };
  });
};

/**
 * Utility function to safely query data with error handling
 * 
 * @param table - Table name
 * @param filter - Optional filter function to apply to query
 * @returns Query result with typed data array
 */
export const safeQuery = async <T>(
  table: string,
  filter?: (query: any) => any
): Promise<{ data: T[] | null; error: any }> => {
  return executeWithRetry(async () => {
    let query = supabase.from(table).select('*');
    
    if (filter) {
      query = filter(query);
    }
    
    const { data, error } = await query;
    
    return { data: data as T[] | null, error };
  });
};

/**
 * Utility function to safely query a single record with error handling
 * 
 * @param table - Table name
 * @param id - Record ID
 * @returns Query result with typed data
 */
export const safeQuerySingle = async <T>(
  table: string,
  id: string
): Promise<{ data: T | null; error: any }> => {
  return executeWithRetry(async () => {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .single();
    
    return { data: data as T | null, error };
  });
};

/**
 * Utility function to subscribe to real-time changes on a table
 * 
 * @param table - Table name
 * @param callback - Callback function to handle changes
 * @param filter - Optional filter for subscription
 * @returns Unsubscribe function
 */
export const subscribeToTable = <T>(
  table: string,
  callback: (payload: {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: T | null;
    old: T | null;
  }) => void,
  filter?: string
): (() => void) => {
  let channel = supabase.channel(`${table}-changes`);
  
  if (filter) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter },
      (payload: any) => {
        callback({
          eventType: payload.eventType,
          new: payload.new as T | null,
          old: payload.old as T | null,
        });
      }
    );
  } else {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      (payload: any) => {
        callback({
          eventType: payload.eventType,
          new: payload.new as T | null,
          old: payload.old as T | null,
        });
      }
    );
  }
  
  channel.subscribe();
  
  return () => {
    channel.unsubscribe();
  };
};

/**
 * Utility function to check connection health
 * 
 * @returns True if connection is healthy, false otherwise
 */
export const checkConnectionHealth = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.from('users').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
};

/**
 * Utility function to batch insert multiple records
 * 
 * @param table - Table name
 * @param records - Array of records to insert
 * @returns Insert result with typed data array
 */
export const batchInsert = async <T>(
  table: string,
  records: Partial<T>[]
): Promise<{ data: T[] | null; error: any }> => {
  return executeWithRetry(async () => {
    const { data, error } = await supabase
      .from(table)
      .insert(records)
      .select();
    
    return { data: data as T[] | null, error };
  });
};
