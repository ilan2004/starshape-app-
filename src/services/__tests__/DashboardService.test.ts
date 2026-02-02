/**
 * Unit tests for DashboardService
 * 
 * Tests the dashboard service functionality including:
 * - Getting team status with member information
 * - Calculating active and completed task counts
 * - Aggregating weekly hours for all team members
 * - Real-time subscription to updates
 */

import { DashboardService } from '../DashboardService';
import { authService } from '../AuthService';
import { TimeTrackingService } from '../TimeTrackingService';
import { supabase } from '@/config/supabase';
import { TaskType, TaskStatus } from '@/types/task';

// Mock dependencies
jest.mock('@/config/supabase', () => ({
  supabase: {
    from: jest.fn(),
    channel: jest.fn(),
  },
}));

jest.mock('../AuthService', () => ({
  authService: {
    getCurrentUser: jest.fn(),
  },
}));

jest.mock('../TimeTrackingService', () => ({
  TimeTrackingService: {
    getWeeklyHours: jest.fn(),
  },
}));

describe('DashboardService', () => {
  let dashboardService: DashboardService;

  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    role: 'member' as const,
    createdAt: new Date(),
  };

  const mockUsers = [
    {
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'admin',
      created_at: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'user-2',
      name: 'Bob',
      email: 'bob@example.com',
      role: 'member',
      created_at: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'user-3',
      name: 'Charlie',
      email: 'charlie@example.com',
      role: 'member',
      created_at: '2024-01-01T00:00:00.000Z',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    dashboardService = new DashboardService();
    (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);
  });

  afterEach(() => {
    dashboardService.cleanup();
  });

  describe('getTeamStatus', () => {
    it('should return team status with all members', async () => {
      // Mock users query
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      };

      // Mock active sessions for each user
      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn()
                    .mockResolvedValueOnce({
                      data: { start_time: '2024-01-15T09:00:00.000Z' },
                      error: null,
                    })
                    .mockResolvedValueOnce({
                      data: null,
                      error: null,
                    })
                    .mockResolvedValueOnce({
                      data: { start_time: '2024-01-15T10:00:00.000Z' },
                      error: null,
                    }),
                }),
              }),
            }),
          }),
        }),
      };

      // Mock active tasks count
      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: 5,
              error: null,
            }),
          }),
        }),
      };

      // Mock completed tasks count
      const completedTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              gte: jest.fn().mockReturnValue({
                lt: jest.fn().mockResolvedValue({
                  count: 3,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery)
        .mockReturnValueOnce(completedTasksQuery);

      // Mock weekly hours
      (TimeTrackingService.getWeeklyHours as jest.Mock)
        .mockResolvedValueOnce(35)
        .mockResolvedValueOnce(40)
        .mockResolvedValueOnce(38);

      const result = await dashboardService.getTeamStatus();

      expect(result.members).toHaveLength(3);
      expect(result.members[0]).toMatchObject({
        userId: 'user-1',
        name: 'Alice',
        isWorking: true,
        weeklyHours: 35,
      });
      expect(result.members[1]).toMatchObject({
        userId: 'user-2',
        name: 'Bob',
        isWorking: false,
        weeklyHours: 40,
      });
      expect(result.members[2]).toMatchObject({
        userId: 'user-3',
        name: 'Charlie',
        isWorking: true,
        weeklyHours: 38,
      });
      expect(result.activeTasks).toBe(5);
      expect(result.completedTasksThisWeek).toBe(3);
      expect(result.lastUpdated).toBeInstanceOf(Date);
    });

    it('should throw error if user not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      await expect(dashboardService.getTeamStatus()).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error if no users found', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      });

      await expect(dashboardService.getTeamStatus()).rejects.toThrow(
        'No users found'
      );
    });

    it('should throw error on users query failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' },
          }),
        }),
      });

      await expect(dashboardService.getTeamStatus()).rejects.toThrow(
        'Failed to fetch users'
      );
    });

    it('should throw error on active tasks query failure', async () => {
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      };

      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      };

      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery);

      (TimeTrackingService.getWeeklyHours as jest.Mock).mockResolvedValue(0);

      await expect(dashboardService.getTeamStatus()).rejects.toThrow(
        'Failed to fetch active tasks'
      );
    });

    it('should throw error on completed tasks query failure', async () => {
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      };

      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      };

      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: 5,
              error: null,
            }),
          }),
        }),
      };

      const completedTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              gte: jest.fn().mockReturnValue({
                lt: jest.fn().mockResolvedValue({
                  count: null,
                  error: { message: 'Database error' },
                }),
              }),
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery)
        .mockReturnValueOnce(completedTasksQuery);

      (TimeTrackingService.getWeeklyHours as jest.Mock).mockResolvedValue(0);

      await expect(dashboardService.getTeamStatus()).rejects.toThrow(
        'Failed to fetch completed tasks'
      );
    });

    it('should handle zero active tasks', async () => {
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [mockUsers[0]],
            error: null,
          }),
        }),
      };

      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      };

      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: 0,
              error: null,
            }),
          }),
        }),
      };

      const completedTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              gte: jest.fn().mockReturnValue({
                lt: jest.fn().mockResolvedValue({
                  count: 0,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery)
        .mockReturnValueOnce(completedTasksQuery);

      (TimeTrackingService.getWeeklyHours as jest.Mock).mockResolvedValue(0);

      const result = await dashboardService.getTeamStatus();

      expect(result.activeTasks).toBe(0);
      expect(result.completedTasksThisWeek).toBe(0);
    });

    it('should handle members with zero weekly hours', async () => {
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [mockUsers[0]],
            error: null,
          }),
        }),
      };

      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      };

      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: 0,
              error: null,
            }),
          }),
        }),
      };

      const completedTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              gte: jest.fn().mockReturnValue({
                lt: jest.fn().mockResolvedValue({
                  count: 0,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery)
        .mockReturnValueOnce(completedTasksQuery);

      (TimeTrackingService.getWeeklyHours as jest.Mock).mockResolvedValue(0);

      const result = await dashboardService.getTeamStatus();

      expect(result.members[0].weeklyHours).toBe(0);
    });
  });

  describe('subscribeToUpdates', () => {
    it('should subscribe to work_sessions and tasks changes', () => {
      const mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis(),
        unsubscribe: jest.fn(),
      };

      (supabase.channel as jest.Mock).mockReturnValue(mockChannel);

      const callback = jest.fn();
      const unsubscribe = dashboardService.subscribeToUpdates(callback);

      expect(supabase.channel).toHaveBeenCalledWith('work_sessions_changes');
      expect(supabase.channel).toHaveBeenCalledWith('tasks_changes');
      expect(mockChannel.on).toHaveBeenCalledWith(
        'postgres_changes',
        expect.objectContaining({
          event: '*',
          schema: 'public',
          table: 'work_sessions',
        }),
        expect.any(Function)
      );
      expect(mockChannel.on).toHaveBeenCalledWith(
        'postgres_changes',
        expect.objectContaining({
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `type=eq.${TaskType.TEAM}`,
        }),
        expect.any(Function)
      );
      expect(mockChannel.subscribe).toHaveBeenCalledTimes(2);

      // Test unsubscribe
      unsubscribe();
      expect(mockChannel.unsubscribe).toHaveBeenCalledTimes(2);
    });

    it('should call callback with updated team status on work session change', async () => {
      const mockChannel = {
        on: jest.fn().mockImplementation((event, config, handler) => {
          if (config.table === 'work_sessions') {
            // Store the handler to call it later
            mockChannel.workSessionHandler = handler;
          }
          return mockChannel;
        }),
        subscribe: jest.fn().mockReturnThis(),
        unsubscribe: jest.fn(),
        workSessionHandler: null as any,
      };

      (supabase.channel as jest.Mock).mockReturnValue(mockChannel);

      const callback = jest.fn();
      dashboardService.subscribeToUpdates(callback);

      // Mock getTeamStatus for the callback
      const mockTeamStatus = {
        members: [],
        activeTasks: 0,
        completedTasksThisWeek: 0,
        lastUpdated: new Date(),
      };

      // Setup mocks for getTeamStatus
      const usersQuery = {
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [mockUsers[0]],
            error: null,
          }),
        }),
      };

      const activeSessionQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      };

      const activeTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            in: jest.fn().mockResolvedValue({
              count: 0,
              error: null,
            }),
          }),
        }),
      };

      const completedTasksQuery = {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              gte: jest.fn().mockReturnValue({
                lt: jest.fn().mockResolvedValue({
                  count: 0,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      (supabase.from as jest.Mock)
        .mockReturnValueOnce(usersQuery)
        .mockReturnValueOnce(activeSessionQuery)
        .mockReturnValueOnce(activeTasksQuery)
        .mockReturnValueOnce(completedTasksQuery);

      (TimeTrackingService.getWeeklyHours as jest.Mock).mockResolvedValue(0);

      // Trigger the work session change handler
      await mockChannel.workSessionHandler();

      // Wait for async callback
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(callback).toHaveBeenCalled();
    });

    it('should handle errors in callback gracefully', async () => {
      const mockChannel = {
        on: jest.fn().mockImplementation((event, config, handler) => {
          if (config.table === 'work_sessions') {
            mockChannel.workSessionHandler = handler;
          }
          return mockChannel;
        }),
        subscribe: jest.fn().mockReturnThis(),
        unsubscribe: jest.fn(),
        workSessionHandler: null as any,
      };

      (supabase.channel as jest.Mock).mockReturnValue(mockChannel);

      const callback = jest.fn();
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      dashboardService.subscribeToUpdates(callback);

      // Mock getTeamStatus to throw error
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' },
          }),
        }),
      });

      // Trigger the handler
      await mockChannel.workSessionHandler();

      // Wait for async callback
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(callback).not.toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('cleanup', () => {
    it('should unsubscribe from all channels', () => {
      const mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis(),
        unsubscribe: jest.fn(),
      };

      (supabase.channel as jest.Mock).mockReturnValue(mockChannel);

      const callback = jest.fn();
      dashboardService.subscribeToUpdates(callback);

      dashboardService.cleanup();

      expect(mockChannel.unsubscribe).toHaveBeenCalledTimes(2);
    });

    it('should handle cleanup with no active subscriptions', () => {
      expect(() => dashboardService.cleanup()).not.toThrow();
    });
  });
});
