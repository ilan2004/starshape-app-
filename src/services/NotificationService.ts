/**
 * Notification Service for Starshape Team Manager
 * 
 * Manages notifications with CRUD operations and type-based routing.
 * Implements notification generation for task completions and rulebook updates.
 * 
 * Requirements:
 * - 4.1: Send notification to all team members when a Team_Task is marked complete
 * - 4.2: Send notification to project members when a Project_Task is marked complete
 * - 4.3: Send notification to Task_Owner when their task is marked complete
 * - 4.4: Display notifications within the application interface
 * - 4.5: Persist notification delivery status to Supabase
 * - 4.6: Send notification to all team members when Rulebook is updated
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import {
  Notification,
  DbNotification,
  CreateNotificationInput,
  NotificationType,
} from '../types/notification';
import { Task, TaskType } from '../types/task';

/**
 * NotificationService class
 * Provides CRUD operations for notifications with type-based routing
 */
export class NotificationService {
  /**
   * Send a notification to a user
   * Creates and persists a notification with type-based routing
   * 
   * @param notificationInput - The notification data to create
   * @returns Promise resolving to the created notification
   * @throws Error if creation fails
   * 
   * Validates: Requirements 4.4, 4.5
   */
  async sendNotification(notificationInput: CreateNotificationInput): Promise<Notification> {
    try {
      // Validate input
      this.validateNotificationInput(notificationInput);

      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: notificationInput.userId,
          type: notificationInput.type,
          title: notificationInput.title,
          message: notificationInput.message,
          related_id: notificationInput.relatedId || null,
          read: false,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to send notification: ${error.message}`);
      }

      if (!data) {
        throw new Error('Failed to send notification: No data returned');
      }

      return this.mapDbNotificationToNotification(data as DbNotification);
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Get notifications for a user
   * Returns all notifications for the specified user, ordered by creation date
   * 
   * @param userId - The ID of the user to get notifications for
   * @returns Promise resolving to array of notifications
   * @throws Error if retrieval fails
   * 
   * Validates: Requirements 4.4, 4.5
   */
  async getNotifications(userId: string): Promise<Notification[]> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch notifications: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      return data.map((dbNotification: DbNotification) =>
        this.mapDbNotificationToNotification(dbNotification)
      );
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  /**
   * Mark a notification as read
   * Updates the read status of a specific notification
   * 
   * @param notificationId - The ID of the notification to mark as read
   * @returns Promise that resolves when update is complete
   * @throws Error if update fails
   * 
   * Validates: Requirements 4.4, 4.5
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) {
        throw new Error(`Failed to mark notification as read: ${error.message}`);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   * Updates the read status of all notifications for the specified user
   * 
   * @param userId - The ID of the user whose notifications to mark as read
   * @returns Promise that resolves when update is complete
   * @throws Error if update fails
   * 
   * Validates: Requirements 4.4, 4.5
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);

      if (error) {
        throw new Error(`Failed to mark all notifications as read: ${error.message}`);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Generate and send notifications for task completion
   * Implements type-based routing:
   * - Team tasks: notify all team members
   * - Project tasks: notify all project members (currently all team members)
   * - Personal tasks: notify task owner if different from creator
   * 
   * @param task - The completed task
   * @returns Promise that resolves when all notifications are sent
   * @throws Error if notification generation fails
   * 
   * Validates: Requirements 4.1, 4.2, 4.3
   */
  async notifyTaskCompletion(task: Task): Promise<void> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Unauthorized: No authenticated user');
      }

      // Get all team members
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id');

      if (usersError) {
        throw new Error(`Failed to fetch users: ${usersError.message}`);
      }

      if (!users || users.length === 0) {
        return;
      }

      const notifications: CreateNotificationInput[] = [];

      if (task.type === TaskType.TEAM) {
        // Notify all team members except the one who completed it
        for (const user of users) {
          if (user.id !== currentUser.id) {
            notifications.push({
              userId: user.id,
              type: NotificationType.TASK_COMPLETED,
              title: 'Team Task Completed',
              message: `${currentUser.name} completed the task: ${task.title}`,
              relatedId: task.id,
            });
          }
        }
      } else if (task.type === TaskType.PROJECT) {
        // Notify all project members (currently all team members except completer)
        // TODO: Implement project membership when project feature is added
        for (const user of users) {
          if (user.id !== currentUser.id) {
            notifications.push({
              userId: user.id,
              type: NotificationType.TASK_COMPLETED,
              title: 'Project Task Completed',
              message: `${currentUser.name} completed the project task: ${task.title}`,
              relatedId: task.id,
            });
          }
        }
      } else if (task.type === TaskType.PERSONAL) {
        // Notify task owner if different from completer
        if (task.ownerId && task.ownerId !== currentUser.id) {
          notifications.push({
            userId: task.ownerId,
            type: NotificationType.TASK_COMPLETED,
            title: 'Task Completed',
            message: `${currentUser.name} completed your task: ${task.title}`,
            relatedId: task.id,
          });
        }
      }

      // Also notify the task owner if they exist and are different from completer
      if (task.ownerId && task.ownerId !== currentUser.id) {
        // Check if we haven't already added a notification for this user
        const alreadyNotified = notifications.some(n => n.userId === task.ownerId);
        if (!alreadyNotified) {
          notifications.push({
            userId: task.ownerId,
            type: NotificationType.TASK_COMPLETED,
            title: 'Your Task Completed',
            message: `${currentUser.name} completed your assigned task: ${task.title}`,
            relatedId: task.id,
          });
        }
      }

      // Send all notifications
      await Promise.all(
        notifications.map(notification => this.sendNotification(notification))
      );
    } catch (error) {
      console.error('Error notifying task completion:', error);
      throw error;
    }
  }

  /**
   * Generate and send notifications for rulebook updates
   * Notifies all team members when the rulebook is modified
   * 
   * @param ruleTitle - The title of the rule that was updated
   * @param action - The action performed (created, updated, deleted)
   * @returns Promise that resolves when all notifications are sent
   * @throws Error if notification generation fails
   * 
   * Validates: Requirements 4.6
   */
  async notifyRulebookUpdate(ruleTitle: string, action: 'created' | 'updated' | 'deleted'): Promise<void> {
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Unauthorized: No authenticated user');
      }

      // Get all team members
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id');

      if (usersError) {
        throw new Error(`Failed to fetch users: ${usersError.message}`);
      }

      if (!users || users.length === 0) {
        return;
      }

      const actionText = action === 'created' ? 'added' : action === 'updated' ? 'updated' : 'removed';
      const notifications: CreateNotificationInput[] = [];

      // Notify all team members except the one who made the change
      for (const user of users) {
        if (user.id !== currentUser.id) {
          notifications.push({
            userId: user.id,
            type: NotificationType.RULEBOOK_UPDATED,
            title: 'Rulebook Updated',
            message: `${currentUser.name} ${actionText} a rule: ${ruleTitle}`,
          });
        }
      }

      // Send all notifications
      await Promise.all(
        notifications.map(notification => this.sendNotification(notification))
      );
    } catch (error) {
      console.error('Error notifying rulebook update:', error);
      throw error;
    }
  }

  /**
   * Send daily MVP notifications to all users
   * Calls the Supabase function to calculate and send previous day's productivity summary
   * This can be used for manual triggering or application-based scheduling
   * 
   * @param date - Optional date to send MVP for (defaults to yesterday)
   * @returns Promise resolving to number of notifications sent
   * @throws Error if notification generation fails
   */
  async sendDailyMVPNotifications(date?: Date): Promise<number> {
    try {
      // Format date as YYYY-MM-DD if provided
      const dateParam = date
        ? date.toISOString().split('T')[0]
        : new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Call the Supabase function to send daily MVP notifications
      const { data, error } = await supabase.rpc('send_daily_mvp_notifications', {
        p_date: dateParam,
      });

      if (error) {
        throw new Error(`Failed to send daily MVP notifications: ${error.message}`);
      }

      console.log(`Sent ${data} daily MVP notifications`);
      return data as number;
    } catch (error) {
      console.error('Error sending daily MVP notifications:', error);
      throw error;
    }
  }


  /**
   * Validate notification input data
   * 
   * @param input - The notification input to validate
   * @throws Error if validation fails
   */
  private validateNotificationInput(input: CreateNotificationInput): void {
    if (!input.userId || input.userId.trim().length === 0) {
      throw new Error('Validation error: User ID is required');
    }

    if (!input.type) {
      throw new Error('Validation error: Notification type is required');
    }

    if (!input.title || input.title.trim().length === 0) {
      throw new Error('Validation error: Title is required');
    }

    if (!input.message || input.message.trim().length === 0) {
      throw new Error('Validation error: Message is required');
    }

    // Length validations
    if (input.title.length > 200) {
      throw new Error('Validation error: Title must be 200 characters or less');
    }

    if (input.message.length > 1000) {
      throw new Error('Validation error: Message must be 1000 characters or less');
    }

    // Enum validation
    if (!Object.values(NotificationType).includes(input.type)) {
      throw new Error('Validation error: Invalid notification type');
    }
  }

  /**
   * Map database notification record to Notification type
   * 
   * @param dbNotification - Database notification record
   * @returns Notification object
   */
  private mapDbNotificationToNotification(dbNotification: DbNotification): Notification {
    return {
      id: dbNotification.id,
      userId: dbNotification.user_id,
      type: dbNotification.type as NotificationType,
      title: dbNotification.title,
      message: dbNotification.message,
      relatedId: dbNotification.related_id,
      read: dbNotification.read,
      createdAt: new Date(dbNotification.created_at),
    };
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
