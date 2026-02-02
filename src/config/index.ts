export * from './supabase';

/**
 * App configuration constants
 */
export const APP_CONFIG = {
  // API Configuration
  apiTimeout: parseInt(process.env.EXPO_PUBLIC_API_TIMEOUT || '10000', 10),
  
  // Work hour thresholds
  dailyThreshold: parseInt(process.env.EXPO_PUBLIC_DAILY_THRESHOLD || '8', 10),
  weeklyThreshold: parseInt(process.env.EXPO_PUBLIC_WEEKLY_THRESHOLD || '40', 10),
  
  // Environment
  environment: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  isDevelopment: process.env.EXPO_PUBLIC_APP_ENV === 'development',
  isProduction: process.env.EXPO_PUBLIC_APP_ENV === 'production',
  
  // Real-time sync configuration
  syncInterval: 2000, // 2 seconds for real-time updates
  maxRetries: 3,
  retryDelay: 1000, // 1 second
  
  // Offline configuration
  offlineQueueMaxSize: 100,
  syncBatchSize: 10,
} as const;

/**
 * Theme configuration (will be expanded in UI implementation)
 */
export const THEME_CONFIG = {
  colors: {
    primary: {
      orange: '#FF7A59',
      coral: '#FFB84D',
    },
    background: {
      light: '#F9FAFB',
      white: '#FFFFFF',
    },
    text: {
      primary: '#1F2937',
      secondary: '#6B7280',
    },
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  borderRadius: {
    small: 8,
    medium: 12,
    large: 20,
  },
} as const;
