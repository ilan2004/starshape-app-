/**
 * Authentication Service for Starshape Team Manager
 * 
 * Handles user authentication, session management, and authorization checks.
 * Implements session persistence using AsyncStorage and automatic token refresh.
 * 
 * Requirements:
 * - 9.1: Authenticate users through Supabase authentication
 * - 9.2: Require valid credentials for application access
 * - 9.3: Maintain user session state across app restarts
 * - 9.4: Restrict Rulebook editing to authorized users only
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../config/supabase';
import { User, UserRole, Permission, DbUser, StoredSession } from '../types/auth';

const SESSION_STORAGE_KEY = 'starshape-auth-session';

/**
 * AuthService class
 * Provides authentication and authorization functionality
 */
export class AuthService {
  private currentUser: User | null = null;

  /**
   * Sign up a new user with email, password, and name
   * 
   * @param email - User's email address
   * @param password - User's password
   * @param name - User's full name
   * @returns Promise resolving to the authenticated User
   * @throws Error if sign up fails
   * 
   * Validates: Requirements 9.1, 9.2
   */
  async signUp(email: string, password: string, name: string): Promise<User> {
    try {
      console.log('[AuthService] Starting sign up process...', { email, name });
      
      // Create auth user with Supabase
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name, // Store name in auth metadata as backup
          },
        },
      });

      console.log('[AuthService] Supabase signUp response:', {
        hasUser: !!authData?.user,
        hasSession: !!authData?.session,
        userId: authData?.user?.id,
        error: authError,
      });

      if (authError) {
        console.error('[AuthService] Sign up auth error:', authError);
        throw new Error(`Sign up failed: ${authError.message}`);
      }

      if (!authData.user) {
        console.error('[AuthService] No user data returned from signUp');
        throw new Error('Sign up failed: No user data returned');
      }

      // Check if email confirmation is required
      if (!authData.session) {
        console.log('[AuthService] Email confirmation required');
        // Email confirmation is enabled - user needs to verify email
        throw new Error('Please check your email to verify your account before signing in.');
      }

      console.log('[AuthService] Creating user profile in database...');
      
      // Create user profile in database
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email,
          name,
          role: 'member', // Default role is member
        });

      if (profileError) {
        console.error('[AuthService] Failed to create user profile:', profileError);
        throw new Error(`Failed to create user profile: ${profileError.message}`);
      }

      console.log('[AuthService] User profile created, fetching...');

      // Fetch the created user profile
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      console.log('[AuthService] Fetch user profile response:', {
        hasData: !!userData,
        error: userError,
      });

      if (userError || !userData) {
        console.error('[AuthService] Failed to fetch user profile:', userError);
        throw new Error('Failed to fetch user profile');
      }

      // Convert database user to User type
      const user = this.mapDbUserToUser(userData as DbUser);
      this.currentUser = user;

      console.log('[AuthService] User profile fetched successfully, persisting session...');

      // Persist session to AsyncStorage
      await this.persistSession({
        user,
        accessToken: authData.session.access_token,
        refreshToken: authData.session.refresh_token,
        expiresAt: authData.session.expires_at || 0,
      });

      console.log('[AuthService] Sign up completed successfully');
      return user;
    } catch (error) {
      console.error('[AuthService] Sign up error:', error);
      console.error('[AuthService] Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      // Clear any partial session data
      await this.clearSession();
      throw error;
    }
  }

  /**
   * Sign in a user with email and password
   * 
   * @param email - User's email address
   * @param password - User's password
   * @returns Promise resolving to the authenticated User
   * @throws Error if authentication fails
   * 
   * Validates: Requirements 9.1, 9.2
   */
  async signIn(email: string, password: string): Promise<User> {
    try {
      // Authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        throw new Error(`Authentication failed: ${authError.message}`);
      }

      if (!authData.user || !authData.session) {
        throw new Error('Authentication failed: No user data returned');
      }

      // Fetch user profile from database
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (userError || !userData) {
        throw new Error('Failed to fetch user profile');
      }

      // Convert database user to User type
      const user = this.mapDbUserToUser(userData as DbUser);
      this.currentUser = user;

      // Persist session to AsyncStorage
      await this.persistSession({
        user,
        accessToken: authData.session.access_token,
        refreshToken: authData.session.refresh_token,
        expiresAt: authData.session.expires_at || 0,
      });

      return user;
    } catch (error) {
      // Clear any partial session data
      await this.clearSession();
      throw error;
    }
  }

  /**
   * Sign out the current user
   * Clears session from Supabase and local storage
   * 
   * @returns Promise that resolves when sign out is complete
   * 
   * Validates: Requirements 9.1
   */
  async signOut(): Promise<void> {
    try {
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Error signing out from Supabase:', error);
        // Continue with local cleanup even if Supabase signout fails
      }
    } finally {
      // Always clear local session
      this.currentUser = null;
      await this.clearSession();
    }
  }

  /**
   * Get the currently authenticated user
   * 
   * @returns The current User or null if not authenticated
   * 
   * Validates: Requirements 9.1, 9.3
   */
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  /**
   * Check if the current user has a specific permission
   * 
   * @param permission - The permission to check
   * @returns True if the user has the permission, false otherwise
   * 
   * Validates: Requirements 9.4
   */
  isAuthorized(permission: Permission): boolean {
    if (!this.currentUser) {
      return false;
    }

    // Admin users have all permissions
    if (this.currentUser.role === UserRole.ADMIN) {
      return true;
    }

    // Check specific permissions for non-admin users
    switch (permission) {
      case Permission.EDIT_RULEBOOK:
        // Only admins can edit rulebook
        return false;
      case Permission.VIEW_ALL_ANALYTICS:
        // All authenticated users can view analytics
        return true;
      default:
        return false;
    }
  }

  /**
   * Refresh the current session
   * Automatically refreshes the access token using the refresh token
   * 
   * @returns Promise that resolves when refresh is complete
   * @throws Error if refresh fails
   * 
   * Validates: Requirements 9.3
   */
  async refreshSession(): Promise<void> {
    try {
      // Supabase client handles token refresh automatically
      const { data, error } = await supabase.auth.refreshSession();

      if (error) {
        throw new Error(`Session refresh failed: ${error.message}`);
      }

      if (!data.session || !data.user) {
        throw new Error('Session refresh failed: No session data returned');
      }

      // Fetch updated user profile
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (userError || !userData) {
        throw new Error('Failed to fetch user profile after refresh');
      }

      // Update current user
      const user = this.mapDbUserToUser(userData as DbUser);
      this.currentUser = user;

      // Update persisted session
      await this.persistSession({
        user,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at || 0,
      });
    } catch (error) {
      // If refresh fails, clear session
      await this.signOut();
      throw error;
    }
  }

  /**
   * Restore session from AsyncStorage
   * Called on app startup to restore user session
   * 
   * @returns Promise resolving to the restored User or null if no valid session
   * 
   * Validates: Requirements 9.3
   */
  async restoreSession(): Promise<User | null> {
    try {
      // Get stored session
      const storedSessionJson = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      
      if (!storedSessionJson) {
        return null;
      }

      const storedSession: StoredSession = JSON.parse(storedSessionJson);

      // Check if session is expired
      const now = Date.now();
      if (storedSession.expiresAt * 1000 < now) {
        // Session expired, try to refresh
        try {
          await this.refreshSession();
          return this.currentUser;
        } catch {
          // Refresh failed, clear session
          await this.clearSession();
          return null;
        }
      }

      // Restore user from stored session
      this.currentUser = storedSession.user;

      // Verify session with Supabase
      const { data, error } = await supabase.auth.getSession();
      
      if (error || !data.session) {
        // Session invalid, clear it
        await this.clearSession();
        this.currentUser = null;
        return null;
      }

      return this.currentUser;
    } catch (error) {
      console.error('Error restoring session:', error);
      await this.clearSession();
      return null;
    }
  }

  /**
   * Persist session to AsyncStorage
   * 
   * @param session - Session data to persist
   * @returns Promise that resolves when persistence is complete
   */
  private async persistSession(session: StoredSession): Promise<void> {
    try {
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch (error) {
      console.error('Error persisting session:', error);
      throw new Error('Failed to persist session');
    }
  }

  /**
   * Clear session from AsyncStorage
   * 
   * @returns Promise that resolves when clearing is complete
   */
  private async clearSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing session:', error);
    }
  }

  /**
   * Map database user record to User type
   * 
   * @param dbUser - Database user record
   * @returns User object
   */
  private mapDbUserToUser(dbUser: DbUser): User {
    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role as UserRole,
      createdAt: new Date(dbUser.created_at),
    };
  }
}

// Export singleton instance
export const authService = new AuthService();
