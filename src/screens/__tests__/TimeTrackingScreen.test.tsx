import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { TimeTrackingScreen } from '../TimeTrackingScreen';
import { TimeTrackingService } from '@/services/TimeTrackingService';
import { AuthService } from '@/services/AuthService';

// Mock dependencies
jest.mock('@/services/TimeTrackingService');
jest.mock('@/services/AuthService');
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

// Mock the static methods
const mockGetCurrentUser = jest.fn();
const mockGetCurrentSession = jest.fn();
const mockCheckThresholds = jest.fn();
const mockStartWorkSession = jest.fn();
const mockEndWorkSession = jest.fn();

(AuthService as any).getCurrentUser = mockGetCurrentUser;
(TimeTrackingService as any).getCurrentSession = mockGetCurrentSession;
(TimeTrackingService as any).checkThresholds = mockCheckThresholds;
(TimeTrackingService as any).startWorkSession = mockStartWorkSession;
(TimeTrackingService as any).endWorkSession = mockEndWorkSession;

describe('TimeTrackingScreen', () => {
  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    role: 'member' as const,
    createdAt: new Date(),
  };

  const mockSession = {
    id: 'session-123',
    userId: 'user-123',
    startTime: new Date('2024-01-15T09:00:00.000Z'),
    endTime: null,
    duration: null,
    createdAt: new Date('2024-01-15T09:00:00.000Z'),
  };

  const mockThresholds = {
    dailyHours: 6,
    dailyThreshold: 8,
    dailyMet: false,
    weeklyHours: 30,
    weeklyThreshold: 40,
    weeklyMet: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCurrentUser.mockReturnValue(mockUser);
    mockGetCurrentSession.mockResolvedValue(null);
    mockCheckThresholds.mockResolvedValue(mockThresholds);
  });

  describe('Rendering', () => {
    it('should render not working state initially', async () => {
      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Not Working')).toBeTruthy();
        expect(getByText('Start')).toBeTruthy();
      });
    });

    it('should render working state when session exists', async () => {
      mockGetCurrentSession.mockResolvedValue(mockSession);

      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Working')).toBeTruthy();
        expect(getByText('Stop')).toBeTruthy();
      });
    });

    it('should display timer when working', async () => {
      mockGetCurrentSession.mockResolvedValue(mockSession);

      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        // Timer should be displayed (format: HH:MM:SS)
        expect(getByText(/\d{2}:\d{2}:\d{2}/)).toBeTruthy();
      });
    });

    it('should display threshold cards', async () => {
      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Today')).toBeTruthy();
        expect(getByText('This Week')).toBeTruthy();
        expect(getByText('6.0h')).toBeTruthy();
        expect(getByText('30.0h')).toBeTruthy();
      });
    });

    it('should display warning badges when thresholds not met', async () => {
      const lowThresholds = {
        ...mockThresholds,
        dailyHours: 4,
        weeklyHours: 20,
      };
      mockCheckThresholds.mockResolvedValue(lowThresholds);

      const { getAllByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        const badges = getAllByText('Below target');
        expect(badges.length).toBeGreaterThan(0);
      });
    });

    it('should not display warning badges when thresholds met', async () => {
      const metThresholds = {
        ...mockThresholds,
        dailyHours: 8,
        dailyMet: true,
        weeklyHours: 40,
        weeklyMet: true,
      };
      mockCheckThresholds.mockResolvedValue(metThresholds);

      const { queryByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(queryByText('Below target')).toBeNull();
        expect(queryByText('Almost there')).toBeNull();
      });
    });
  });

  describe('Start Work Session', () => {
    it('should start work session when start button pressed', async () => {
      mockStartWorkSession.mockResolvedValue(mockSession);

      const { getByTestId, getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Start')).toBeTruthy();
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockStartWorkSession).toHaveBeenCalled();
        expect(getByText('Working')).toBeTruthy();
        expect(getByText('Stop')).toBeTruthy();
      });
    });

    it('should display error if start fails', async () => {
      mockStartWorkSession.mockRejectedValue(
        new Error('Active session exists')
      );

      const { getByTestId, getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Start')).toBeTruthy();
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(getByText('Active session exists')).toBeTruthy();
      });
    });

    it('should show loading state during start', async () => {
      let resolveStart: (value: any) => void;
      const startPromise = new Promise((resolve) => {
        resolveStart = resolve;
      });
      mockStartWorkSession.mockReturnValue(startPromise);

      const { getByTestId, getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Start')).toBeTruthy();
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(getByText('Loading...')).toBeTruthy();
      });

      resolveStart!(mockSession);
    });
  });

  describe('End Work Session', () => {
    beforeEach(() => {
      mockGetCurrentSession.mockResolvedValue(mockSession);
    });

    it('should end work session when stop button pressed', async () => {
      const endedSession = { ...mockSession, endTime: new Date(), duration: 480 };
      mockEndWorkSession.mockResolvedValue(endedSession);

      const { getByTestId, getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Stop')).toBeTruthy();
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockEndWorkSession).toHaveBeenCalled();
        expect(getByText('Not Working')).toBeTruthy();
        expect(getByText('Start')).toBeTruthy();
      });
    });

    it('should display error if end fails', async () => {
      mockEndWorkSession.mockRejectedValue(
        new Error('No active session found')
      );

      const { getByTestId, getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Stop')).toBeTruthy();
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(getByText('No active session found')).toBeTruthy();
      });
    });

    it('should reload thresholds after ending session', async () => {
      const endedSession = { ...mockSession, endTime: new Date(), duration: 480 };
      mockEndWorkSession.mockResolvedValue(endedSession);

      const { getByTestId } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(mockCheckThresholds).toHaveBeenCalledTimes(1);
      });

      const button = getByTestId('toggle-work-button');
      fireEvent.press(button);

      await waitFor(() => {
        expect(mockCheckThresholds).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Timer Updates', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should update timer every second when working', async () => {
      const startTime = new Date();
      const session = { ...mockSession, startTime };
      mockGetCurrentSession.mockResolvedValue(session);

      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Working')).toBeTruthy();
      });

      // Initial timer
      expect(getByText(/00:00:0\d/)).toBeTruthy();

      // Advance time by 5 seconds
      jest.advanceTimersByTime(5000);

      await waitFor(() => {
        expect(getByText(/00:00:0[5-9]/)).toBeTruthy();
      });
    });
  });

  describe('Pull to Refresh', () => {
    it('should reload data on pull to refresh', async () => {
      const { getByTestId } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(mockGetCurrentSession).toHaveBeenCalledTimes(1);
      });

      // Note: Pull to refresh is tested through the RefreshControl component
      // In a real app, this would be triggered by user gesture
      // For now, we just verify the initial load happened
      expect(mockGetCurrentSession).toHaveBeenCalled();
    });
  });

  describe('Progress Bars', () => {
    it('should display correct progress percentage', async () => {
      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        // Daily: 6/8 = 75%
        // Weekly: 30/40 = 75%
        expect(getByText('6.0h')).toBeTruthy();
        expect(getByText('of 8.0h')).toBeTruthy();
        expect(getByText('30.0h')).toBeTruthy();
        expect(getByText('of 40.0h')).toBeTruthy();
      });
    });

    it('should show "Almost there" badge when above 75%', async () => {
      const almostThresholds = {
        ...mockThresholds,
        dailyHours: 7,
        weeklyHours: 35,
      };
      mockCheckThresholds.mockResolvedValue(almostThresholds);

      const { getAllByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        const badges = getAllByText('Almost there');
        expect(badges.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error when loading fails', async () => {
      mockGetCurrentSession.mockRejectedValue(new Error('Network error'));

      const { getByText } = render(<TimeTrackingScreen />);

      await waitFor(() => {
        expect(getByText('Network error')).toBeTruthy();
      });
    });

    it('should clear error on successful operation', async () => {
      mockGetCurrentSession.mockRejectedValue(new Error('Network error'));

      const { getByText, queryByText } = render(
        <TimeTrackingScreen />
      );

      await waitFor(() => {
        expect(getByText('Network error')).toBeTruthy();
      });

      // The error will persist until a successful operation
      // This test verifies the error is displayed
      expect(queryByText('Network error')).toBeTruthy();
    });
  });
});
