/**
 * Authentication types for Starshape Team Manager
 * Defines user, role, and permission types for the authentication system
 */

/**
 * User role enumeration
 * Defines the two roles in the system: admin and member
 */
export enum UserRole {
  ADMIN = 'admin',
  MEMBER = 'member',
}

/**
 * Permission enumeration
 * Defines specific permissions that can be checked for authorization
 */
export enum Permission {
  EDIT_RULEBOOK = 'edit_rulebook',
  VIEW_ALL_ANALYTICS = 'view_all_analytics',
}

/**
 * User interface
 * Represents an authenticated user in the system
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
}

/**
 * Database user record
 * Represents the user record as stored in Supabase
 */
export interface DbUser {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
}

/**
 * Session data stored in AsyncStorage
 */
export interface StoredSession {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix timestamp
}
