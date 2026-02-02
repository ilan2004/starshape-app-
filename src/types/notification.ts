/**
 * Notification type definitions for Starshape Team Manager
 * 
 * Defines types for the notification system including notification types,
 * notification objects, and related interfaces.
 */

/**
 * Notification type enum
 * Defines the different types of notifications that can be sent
 */
export enum NotificationType {
  TASK_COMPLETED = 'task_completed',
  TASK_ASSIGNED = 'task_assigned',
  TASK_CREATED = 'task_created',
  RULEBOOK_UPDATED = 'rulebook_updated',
  WEEKLY_REPORT = 'weekly_report',
  DAILY_MVP = 'daily_mvp',
  THRESHOLD_WARNING = 'threshold_warning',
}

/**
 * Notification interface
 * Represents a notification in the system
 */
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId: string | null;
  read: boolean;
  createdAt: Date;
}

/**
 * Database notification record
 * Represents a notification as stored in the database
 */
export interface DbNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  related_id: string | null;
  read: boolean;
  created_at: string;
}

/**
 * Create notification input
 * Data required to create a new notification
 */
export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId?: string;
}
