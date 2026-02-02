import { TimeTrackingService } from '../TimeTrackingService';
import { authService } from '../AuthService';
import { supabase } from '@/config/supabase';

// Mock dependencies
jest.mock('@/config/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

jest.mock('../AuthService', () => ({
  AuthService: {
    getCurrentUser: jest.fn(),
  },
  authService: {
    getCurrentUser: jest.fn(),
  },
}));

describe('TimeTrackingService', () => {
  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    role: 'member' as const,
    createdAt: new Date(),
  };

  const mockSession = {
    id: 'session-123',
    user_id: 'user-123',
    start_time: '2024-01-15T09:00:00.000Z',
    end_time: null,
    duration: null,
    created_at: '2024-01-15T09:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);
  });

  describe('startWorkSession', () => {
    it('should create a new work session', async () => {
      const mockInsert = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockSession,
            error: null,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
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
        insert: mockInsert,
      });

      const result = await TimeTrackingService.startWorkSession();

      expect(result).toMatchObject({
        id: 'session-123',
        userId: 'user-123',
        endTime: null,
        duration: null,
      });
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-123',
          end_time: null,
          duration: null,
        })
      );
    });

    it('should throw error if user not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      await expect(
        TimeTrackingService.startWorkSession()
      ).rejects.toThrow('User not authenticated');
    });

    it('should throw error if active session exists', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockSession,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.startWorkSession()
      ).rejects.toThrow('Active session exists');
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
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
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.startWorkSession()
      ).rejects.toThrow('Failed to start work session');
    });
  });

  describe('endWorkSession', () => {
    it('should end active work session and calculate duration', async () => {
      const endedSession = {
        ...mockSession,
        end_time: '2024-01-15T17:00:00.000Z',
        duration: 480, // 8 hours
      };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockSession,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: endedSession,
                error: null,
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.endWorkSession();

      expect(result.endTime).not.toBeNull();
      expect(result.duration).toBeGreaterThan(0);
    });

    it('should throw error if user not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      await expect(TimeTrackingService.endWorkSession()).rejects.toThrow(
        'User not authenticated'
      );
    });

    it('should throw error if no active session found', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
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
      });

      await expect(TimeTrackingService.endWorkSession()).rejects.toThrow(
        'No active session found'
      );
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockSession,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Database error' },
              }),
            }),
          }),
        }),
      });

      await expect(TimeTrackingService.endWorkSession()).rejects.toThrow(
        'Failed to end work session'
      );
    });
  });

  describe('getCurrentSession', () => {
    it('should return active session if exists', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockSession,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getCurrentSession();

      expect(result).not.toBeNull();
      expect(result?.id).toBe('session-123');
      expect(result?.endTime).toBeNull();
    });

    it('should return null if no active session', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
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
      });

      const result = await TimeTrackingService.getCurrentSession();

      expect(result).toBeNull();
    });

    it('should return null if user not authenticated', async () => {
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      const result = await TimeTrackingService.getCurrentSession();

      expect(result).toBeNull();
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: { message: 'Database error' },
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.getCurrentSession()
      ).rejects.toThrow('Failed to get current session');
    });
  });

  describe('getDailyHours', () => {
    it('should calculate total daily hours', async () => {
      const sessions = [
        { duration: 240 }, // 4 hours
        { duration: 180 }, // 3 hours
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: sessions,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getDailyHours(
        'user-123',
        new Date('2024-01-15')
      );

      expect(result).toBe(7); // 420 minutes = 7 hours
    });

    it('should return 0 for no sessions', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getDailyHours(
        'user-123',
        new Date('2024-01-15')
      );

      expect(result).toBe(0);
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: null,
                  error: { message: 'Database error' },
                }),
              }),
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.getDailyHours('user-123', new Date())
      ).rejects.toThrow('Failed to get daily hours');
    });
  });

  describe('getWeeklyHours', () => {
    it('should calculate total weekly hours', async () => {
      const sessions = [
        { duration: 480 }, // 8 hours
        { duration: 480 }, // 8 hours
        { duration: 480 }, // 8 hours
        { duration: 480 }, // 8 hours
        { duration: 480 }, // 8 hours
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: sessions,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getWeeklyHours(
        'user-123',
        new Date('2024-01-15')
      );

      expect(result).toBe(40); // 2400 minutes = 40 hours
    });

    it('should return 0 for no sessions', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getWeeklyHours(
        'user-123',
        new Date('2024-01-15')
      );

      expect(result).toBe(0);
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: null,
                  error: { message: 'Database error' },
                }),
              }),
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.getWeeklyHours('user-123', new Date())
      ).rejects.toThrow('Failed to get weekly hours');
    });
  });

  describe('checkThresholds', () => {
    it('should return threshold status with met thresholds', async () => {
      const sessions = [{ duration: 480 }]; // 8 hours

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: sessions,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.checkThresholds('user-123');

      expect(result.dailyHours).toBe(8);
      expect(result.dailyThreshold).toBe(8);
      expect(result.dailyMet).toBe(true);
    });

    it('should return threshold status with unmet thresholds', async () => {
      const sessions = [{ duration: 240 }]; // 4 hours

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                not: jest.fn().mockResolvedValue({
                  data: sessions,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.checkThresholds('user-123');

      expect(result.dailyHours).toBe(4);
      expect(result.dailyMet).toBe(false);
      expect(result.weeklyMet).toBe(false);
    });
  });

  describe('getWorkStatus', () => {
    it('should return working status when active session exists', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: mockSession,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      const result = await TimeTrackingService.getWorkStatus('user-123');

      expect(result.isWorking).toBe(true);
      expect(result.currentSessionStart).not.toBeNull();
    });

    it('should return not working status when no active session', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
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
      });

      const result = await TimeTrackingService.getWorkStatus('user-123');

      expect(result.isWorking).toBe(false);
      expect(result.currentSessionStart).toBeNull();
    });

    it('should throw error on database failure', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: null,
                    error: { message: 'Database error' },
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      await expect(
        TimeTrackingService.getWorkStatus('user-123')
      ).rejects.toThrow('Failed to get work status');
    });
  });
});
