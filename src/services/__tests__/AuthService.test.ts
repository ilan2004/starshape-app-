/**
 * Unit tests for AuthService
 * Tests authentication, session management, and authorization functionality
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService } from '../AuthService';
import { UserRole, Permission } from '../../types/auth';
import { supabase } from '../../config/supabase';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock Supabase
jest.mock('../../config/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshSession: jest.fn(),
      getSession: jest.fn(),
    },
    from: jest.fn(),
  },
}));

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    authService = new AuthService();
  });

  describe('signIn', () => {
    it('should successfully sign in a user with valid credentials', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.signIn('test@example.com', 'password123');

      expect(user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: UserRole.MEMBER,
        createdAt: new Date('2024-01-01T00:00:00Z'),
      });

      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should throw error with invalid credentials', async () => {
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid credentials' },
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await expect(
        authService.signIn('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Authentication failed: Invalid credentials');

      expect(AsyncStorage.removeItem).toHaveBeenCalled();
    });

    it('should throw error when user profile fetch fails', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'User not found' },
            }),
          }),
        }),
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await expect(
        authService.signIn('test@example.com', 'password123')
      ).rejects.toThrow('Failed to fetch user profile');
    });
  });

  describe('signUp', () => {
    it('should successfully sign up a new user', async () => {
      const mockAuthData = {
        user: { id: 'user-456' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-456',
        email: 'newuser@example.com',
        name: 'New User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      const mockInsert = jest.fn().mockResolvedValue({ error: null });
      const mockSelect = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockUserData,
            error: null,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            insert: mockInsert,
            select: mockSelect,
          };
        }
        return {};
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.signUp('newuser@example.com', 'password123', 'New User');

      expect(user).toEqual({
        id: 'user-456',
        email: 'newuser@example.com',
        name: 'New User',
        role: UserRole.MEMBER,
        createdAt: new Date('2024-01-01T00:00:00Z'),
      });

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'newuser@example.com',
        password: 'password123',
        options: {
          data: {
            name: 'New User',
          },
        },
      });

      expect(mockInsert).toHaveBeenCalledWith({
        id: 'user-456',
        email: 'newuser@example.com',
        name: 'New User',
        role: 'member',
      });

      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should throw error when email confirmation is required', async () => {
      const mockAuthData = {
        user: { id: 'user-456' },
        session: null, // No session means email confirmation required
      };

      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await expect(
        authService.signUp('newuser@example.com', 'password123', 'New User')
      ).rejects.toThrow('Please check your email to verify your account before signing in.');

      expect(AsyncStorage.removeItem).toHaveBeenCalled();
    });

    it('should throw error when sign up fails', async () => {
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Email already registered' },
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await expect(
        authService.signUp('existing@example.com', 'password123', 'Existing User')
      ).rejects.toThrow('Sign up failed: Email already registered');

      expect(AsyncStorage.removeItem).toHaveBeenCalled();
    });
  });

  describe('signOut', () => {
    it('should successfully sign out a user', async () => {
      (supabase.auth.signOut as jest.Mock).mockResolvedValue({
        error: null,
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signOut();

      expect(supabase.auth.signOut).toHaveBeenCalled();
      expect(AsyncStorage.removeItem).toHaveBeenCalled();
      expect(authService.getCurrentUser()).toBeNull();
    });

    it('should clear local session even if Supabase signout fails', async () => {
      (supabase.auth.signOut as jest.Mock).mockResolvedValue({
        error: { message: 'Network error' },
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signOut();

      expect(AsyncStorage.removeItem).toHaveBeenCalled();
      expect(authService.getCurrentUser()).toBeNull();
    });
  });

  describe('getCurrentUser', () => {
    it('should return null when no user is signed in', () => {
      expect(authService.getCurrentUser()).toBeNull();
    });

    it('should return current user after sign in', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'admin',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('test@example.com', 'password123');

      const currentUser = authService.getCurrentUser();
      expect(currentUser).not.toBeNull();
      expect(currentUser?.email).toBe('test@example.com');
      expect(currentUser?.role).toBe(UserRole.ADMIN);
    });
  });

  describe('isAuthorized', () => {
    it('should return false when no user is signed in', () => {
      expect(authService.isAuthorized(Permission.EDIT_RULEBOOK)).toBe(false);
    });

    it('should return true for admin user with EDIT_RULEBOOK permission', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'admin',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('admin@example.com', 'password123');

      expect(authService.isAuthorized(Permission.EDIT_RULEBOOK)).toBe(true);
    });

    it('should return false for member user with EDIT_RULEBOOK permission', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'member@example.com',
        name: 'Member User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('member@example.com', 'password123');

      expect(authService.isAuthorized(Permission.EDIT_RULEBOOK)).toBe(false);
    });

    it('should return true for all authenticated users with VIEW_ALL_ANALYTICS permission', async () => {
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'member@example.com',
        name: 'Member User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('member@example.com', 'password123');

      expect(authService.isAuthorized(Permission.VIEW_ALL_ANALYTICS)).toBe(true);
    });
  });

  describe('refreshSession', () => {
    it('should successfully refresh session', async () => {
      // First sign in
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('test@example.com', 'password123');

      // Now refresh
      const mockRefreshData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'new-access-token',
          refresh_token: 'new-refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      (supabase.auth.refreshSession as jest.Mock).mockResolvedValue({
        data: mockRefreshData,
        error: null,
      });

      await authService.refreshSession();

      expect(supabase.auth.refreshSession).toHaveBeenCalled();
      expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2); // Once for sign in, once for refresh
    });

    it('should sign out user if refresh fails', async () => {
      // First sign in
      const mockAuthData = {
        user: { id: 'user-123' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() / 1000 + 3600,
        },
      };

      const mockUserData = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'member',
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: mockAuthData,
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockUserData,
              error: null,
            }),
          }),
        }),
      });

      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await authService.signIn('test@example.com', 'password123');

      // Now try to refresh with error
      (supabase.auth.refreshSession as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Refresh token expired' },
      });

      (supabase.auth.signOut as jest.Mock).mockResolvedValue({
        error: null,
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await expect(authService.refreshSession()).rejects.toThrow();
      expect(authService.getCurrentUser()).toBeNull();
    });
  });

  describe('restoreSession', () => {
    it('should return null when no stored session exists', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      const user = await authService.restoreSession();

      expect(user).toBeNull();
    });

    it('should restore valid session from storage', async () => {
      const storedSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          name: 'Test User',
          role: UserRole.MEMBER,
          createdAt: new Date('2024-01-01T00:00:00Z'),
        },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        expiresAt: Date.now() / 1000 + 3600, // Not expired
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(storedSession)
      );

      (supabase.auth.getSession as jest.Mock).mockResolvedValue({
        data: {
          session: {
            access_token: 'access-token',
            refresh_token: 'refresh-token',
          },
        },
        error: null,
      });

      const user = await authService.restoreSession();

      expect(user).not.toBeNull();
      expect(user?.id).toBe('user-123');
      expect(user?.email).toBe('test@example.com');
      expect(user?.name).toBe('Test User');
      expect(user?.role).toBe(UserRole.MEMBER);
      expect(authService.getCurrentUser()).toBe(user);
    });

    it('should clear session if stored session is expired and refresh fails', async () => {
      const storedSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          name: 'Test User',
          role: UserRole.MEMBER,
          createdAt: new Date('2024-01-01T00:00:00Z'),
        },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        expiresAt: Date.now() / 1000 - 3600, // Expired
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(storedSession)
      );

      (supabase.auth.refreshSession as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Refresh failed' },
      });

      (supabase.auth.signOut as jest.Mock).mockResolvedValue({
        error: null,
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.restoreSession();

      expect(user).toBeNull();
      expect(AsyncStorage.removeItem).toHaveBeenCalled();
    });

    it('should clear session if Supabase session is invalid', async () => {
      const storedSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          name: 'Test User',
          role: UserRole.MEMBER,
          createdAt: new Date('2024-01-01T00:00:00Z'),
        },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        expiresAt: Date.now() / 1000 + 3600, // Not expired
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(storedSession)
      );

      (supabase.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session: null },
        error: { message: 'Invalid session' },
      });

      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.restoreSession();

      expect(user).toBeNull();
      expect(AsyncStorage.removeItem).toHaveBeenCalled();
    });
  });
});
