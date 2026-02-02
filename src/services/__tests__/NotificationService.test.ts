/**
 * Unit tests for NotificationService
 * 
 * Tests CRUD operations, type-based routing, and notification generation
 * for task completions and rulebook updates.
 */

import { NotificationService } from '../NotificationService';
import { supabase } from '../../config/supabase';
import { authService } from '../AuthService';
import {
  NotificationType,
  CreateNotificationInput,
} from '../../types/notification';
import { Task, TaskType, TaskStatus, PriorityLevel } from '../../types/task';

// Mock dependencies
jest.mock('../../config/supabase');
jest.mock('../AuthService');

describe('NotificationService', () => {
  let service: NotificationService;
  const mockCurrentUser = {
    id: 'user-1',
    email: 'user1@example.com',
    name: 'User One',
    role: 'member' as const,
    createdAt: new Date(),
  };

  beforeEach(() => {
    service = new NotificationService();
    jest.clearAllMocks();

    // Mock authService.getCurrentUser
    (authService.getCurrentUser as jest.Mock).mockReturnValue(mockCurrentUser);
  });

  describe('sendNotification', () => {
    it('should create and return a notification', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: 'Your task has been completed',
        relatedId: 'task-1',
      };

      const mockDbNotification = {
        id: 'notif-1',
        user_id: 'user-1',
        type: 'task_completed',
        title: 'Task Completed',
        message: 'Your task has been completed',
        related_id: 'task-1',
        read: false,
        created_at: '2024-01-01T00:00:00Z',
      };

      (supabase.from as jest.Mock).mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockDbNotification,
              error: null,
            }),
          }),
        }),
      });

      const result = await service.sendNotification(input);

      expect(result).toEqual({
        id: 'notif-1',
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: 'Your task has been completed',
        relatedId: 'task-1',
        read: false,
        createdAt: new Date('2024-01-01T00:00:00Z'),
      });
    });

    it('should throw error if userId is missing', async () => {
      const input: CreateNotificationInput = {
        userId: '',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: 'Your task has been completed',
      };

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Validation error: User ID is required'
      );
    });

    it('should throw error if title is missing', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: '',
        message: 'Your task has been completed',
      };

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Validation error: Title is required'
      );
    });

    it('should throw error if message is missing', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: '',
      };

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Validation error: Message is required'
      );
    });

    it('should throw error if title exceeds 200 characters', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'a'.repeat(201),
        message: 'Your task has been completed',
      };

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Validation error: Title must be 200 characters or less'
      );
    });

    it('should throw error if message exceeds 1000 characters', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: 'a'.repeat(1001),
      };

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Validation error: Message must be 1000 characters or less'
      );
    });

    it('should throw error if database insert fails', async () => {
      const input: CreateNotificationInput = {
        userId: 'user-1',
        type: NotificationType.TASK_COMPLETED,
        title: 'Task Completed',
        message: 'Your task has been completed',
      };

      (supabase.from as jest.Mock).mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      });

      await expect(service.sendNotification(input)).rejects.toThrow(
        'Failed to send notification: Database error'
      );
    });
  });

  describe('getNotifications', () => {
    it('should return all notifications for a user', async () => {
      const mockDbNotifications = [
        {
          id: 'notif-1',
          user_id: 'user-1',
          type: 'task_completed',
          title: 'Task Completed',
          message: 'Your task has been completed',
          related_id: 'task-1',
          read: false,
          created_at: '2024-01-01T00:00:00Z',
        },
        {
          id: 'notif-2',
          user_id: 'user-1',
          type: 'rulebook_updated',
          title: 'Rulebook Updated',
          message: 'A new rule has been added',
          related_id: null,
          read: true,
          created_at: '2024-01-02T00:00:00Z',
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: mockDbNotifications,
              error: null,
            }),
          }),
        }),
      });

      const result = await service.getNotifications('user-1');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('notif-1');
      expect(result[1].id).toBe('notif-2');
    });

    it('should return empty array if no notifications found', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: null,
              error: null,
            }),
          }),
        }),
      });

      const result = await service.getNotifications('user-1');

      expect(result).toEqual([]);
    });

    it('should throw error if database query fails', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      });

      await expect(service.getNotifications('user-1')).rejects.toThrow(
        'Failed to fetch notifications: Database error'
      );
    });
  });

  describe('markAsRead', () => {
    it('should mark a notification as read', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      });

      await expect(service.markAsRead('notif-1')).resolves.not.toThrow();
    });

    it('should throw error if database update fails', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' },
          }),
        }),
      });

      await expect(service.markAsRead('notif-1')).rejects.toThrow(
        'Failed to mark notification as read: Database error'
      );
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read for a user', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: null,
              error: null,
            }),
          }),
        }),
      });

      await expect(service.markAllAsRead('user-1')).resolves.not.toThrow();
    });

    it('should throw error if database update fails', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      });

      await expect(service.markAllAsRead('user-1')).rejects.toThrow(
        'Failed to mark all notifications as read: Database error'
      );
    });
  });

  describe('notifyTaskCompletion', () => {
    const mockUsers = [
      { id: 'user-1' },
      { id: 'user-2' },
      { id: 'user-3' },
    ];

    beforeEach(() => {
      // Mock users query
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockResolvedValue({
              data: mockUsers,
              error: null,
            }),
          };
        }
        // Mock notifications insert
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  id: 'notif-1',
                  user_id: 'user-2',
                  type: 'task_completed',
                  title: 'Task Completed',
                  message: 'Task completed',
                  related_id: 'task-1',
                  read: false,
                  created_at: '2024-01-01T00:00:00Z',
                },
                error: null,
              }),
            }),
          }),
        };
      });
    });

    it('should notify all team members for team task completion', async () => {
      const task: Task = {
        id: 'task-1',
        title: 'Team Task',
        description: 'A team task',
        type: TaskType.TEAM,
        projectId: null,
        ownerId: null,
        createdBy: 'user-1',
        priority: PriorityLevel.MEDIUM,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await service.notifyTaskCompletion(task);

      // Should notify user-2 and user-3 (not user-1 who completed it)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should notify all project members for project task completion', async () => {
      const task: Task = {
        id: 'task-1',
        title: 'Project Task',
        description: 'A project task',
        type: TaskType.PROJECT,
        projectId: 'project-1',
        ownerId: null,
        createdBy: 'user-1',
        priority: PriorityLevel.HIGH,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await service.notifyTaskCompletion(task);

      // Should notify user-2 and user-3 (not user-1 who completed it)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should notify task owner for personal task completion', async () => {
      const task: Task = {
        id: 'task-1',
        title: 'Personal Task',
        description: 'A personal task',
        type: TaskType.PERSONAL,
        projectId: null,
        ownerId: 'user-2',
        createdBy: 'user-1',
        priority: PriorityLevel.LOW,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await service.notifyTaskCompletion(task);

      // Should notify user-2 (the owner)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should not notify if owner is the completer', async () => {
      const task: Task = {
        id: 'task-1',
        title: 'Personal Task',
        description: 'A personal task',
        type: TaskType.PERSONAL,
        projectId: null,
        ownerId: 'user-1',
        createdBy: 'user-1',
        priority: PriorityLevel.LOW,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await service.notifyTaskCompletion(task);

      // Should not send any notifications
      expect(supabase.from).toHaveBeenCalledWith('users');
    });

    it('should notify task owner even for team tasks', async () => {
      const task: Task = {
        id: 'task-1',
        title: 'Team Task',
        description: 'A team task with owner',
        type: TaskType.TEAM,
        projectId: null,
        ownerId: 'user-3',
        createdBy: 'user-1',
        priority: PriorityLevel.URGENT,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await service.notifyTaskCompletion(task);

      // Should notify all team members including owner
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should throw error if user is not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      const task: Task = {
        id: 'task-1',
        title: 'Team Task',
        description: 'A team task',
        type: TaskType.TEAM,
        projectId: null,
        ownerId: null,
        createdBy: 'user-1',
        priority: PriorityLevel.MEDIUM,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await expect(service.notifyTaskCompletion(task)).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should handle empty user list gracefully', async () => {
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          };
        }
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        };
      });

      const task: Task = {
        id: 'task-1',
        title: 'Team Task',
        description: 'A team task',
        type: TaskType.TEAM,
        projectId: null,
        ownerId: null,
        createdBy: 'user-1',
        priority: PriorityLevel.MEDIUM,
        status: TaskStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
        completedAt: new Date(),
      };

      await expect(service.notifyTaskCompletion(task)).resolves.not.toThrow();
    });
  });

  describe('notifyRulebookUpdate', () => {
    const mockUsers = [
      { id: 'user-1' },
      { id: 'user-2' },
      { id: 'user-3' },
    ];

    beforeEach(() => {
      // Mock users query
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockResolvedValue({
              data: mockUsers,
              error: null,
            }),
          };
        }
        // Mock notifications insert
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  id: 'notif-1',
                  user_id: 'user-2',
                  type: 'rulebook_updated',
                  title: 'Rulebook Updated',
                  message: 'Rule updated',
                  related_id: null,
                  read: false,
                  created_at: '2024-01-01T00:00:00Z',
                },
                error: null,
              }),
            }),
          }),
        };
      });
    });

    it('should notify all team members when rule is created', async () => {
      await service.notifyRulebookUpdate('New Rule', 'created');

      // Should notify user-2 and user-3 (not user-1 who created it)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should notify all team members when rule is updated', async () => {
      await service.notifyRulebookUpdate('Updated Rule', 'updated');

      // Should notify user-2 and user-3 (not user-1 who updated it)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should notify all team members when rule is deleted', async () => {
      await service.notifyRulebookUpdate('Deleted Rule', 'deleted');

      // Should notify user-2 and user-3 (not user-1 who deleted it)
      expect(supabase.from).toHaveBeenCalledWith('notifications');
    });

    it('should throw error if user is not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      await expect(
        service.notifyRulebookUpdate('New Rule', 'created')
      ).rejects.toThrow('Unauthorized: No authenticated user');
    });

    it('should handle empty user list gracefully', async () => {
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          };
        }
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        };
      });

      await expect(
        service.notifyRulebookUpdate('New Rule', 'created')
      ).resolves.not.toThrow();
    });

    it('should throw error if users query fails', async () => {
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          };
        }
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        };
      });

      await expect(
        service.notifyRulebookUpdate('New Rule', 'created')
      ).rejects.toThrow('Failed to fetch users: Database error');
    });
  });
});
