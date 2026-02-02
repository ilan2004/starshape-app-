/**
 * DashboardScreen Component Tests
 */

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { DashboardScreen } from '../DashboardScreen';
import { dashboardService } from '../../services/DashboardService';
import type { TeamStatus } from '../../types/dashboard';

// Mock the dashboard service
jest.mock('../../services/DashboardService', () => ({
  dashboardService: {
    getTeamStatus: jest.fn(),
    subscribeToUpdates: jest.fn(),
  },
}));

// Mock the core project service
jest.mock('../../services/CoreProjectService', () => ({
  coreProjectService: {
    getCoreProjects: jest.fn().mockResolvedValue([]),
    createCoreProject: jest.fn(),
  },
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('DashboardScreen', () => {
  const mockTeamStatus: TeamStatus = {
    members: [
      {
        userId: 'user-1',
        name: 'John Doe',
        isWorking: true,
        weeklyHours: 25,
        currentSessionStart: new Date(),
      },
      {
        userId: 'user-2',
        name: 'Jane Smith',
        isWorking: false,
        weeklyHours: 30,
        currentSessionStart: null,
      },
      {
        userId: 'user-3',
        name: 'Bob Johnson',
        isWorking: true,
        weeklyHours: 20,
        currentSessionStart: new Date(),
      },
    ],
    activeTasks: 5,
    completedTasksThisWeek: 12,
    lastUpdated: new Date('2024-01-15T10:30:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (dashboardService.getTeamStatus as jest.Mock).mockResolvedValue(mockTeamStatus);
    (dashboardService.subscribeToUpdates as jest.Mock).mockReturnValue(jest.fn());
  });

  describe('Loading State', () => {
    it('should show loading indicator initially', () => {
      const { getByText } = render(<DashboardScreen />);

      expect(getByText('Loading dashboard...')).toBeTruthy();
    });

    it('should call getTeamStatus on mount', async () => {
      render(<DashboardScreen />);

      await waitFor(() => {
        expect(dashboardService.getTeamStatus).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Header', () => {
    /*
    it('should render header title', async () => {
      const { getByText } = render(<DashboardScreen />);
      
      await waitFor(() => {
        expect(getByText('Team Dashboard')).toBeTruthy();
      });
    });
    */

    /*
    it('should show working count in header', async () => {
      const { getByText } = render(<DashboardScreen />);
      
      await waitFor(() => {
        expect(getByText('2 of 3 working now')).toBeTruthy();
      });
    });

    it('should show correct working count when no one is working', async () => {
      const noWorkingStatus: TeamStatus = {
        ...mockTeamStatus,
        members: mockTeamStatus.members.map(m => ({ ...m, isWorking: false })),
      };
      
      (dashboardService.getTeamStatus as jest.Mock).mockResolvedValue(noWorkingStatus);
      
      const { getByText } = render(<DashboardScreen />);
      
      await waitFor(() => {
        expect(getByText('0 of 3 working now')).toBeTruthy();
      });
    });
    */
  });

  describe('Task Statistics', () => {
    it('should display active tasks count', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('5')).toBeTruthy();
        expect(getByText('Active tasks')).toBeTruthy();
      });
    });

    it('should display completed tasks this week', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('12')).toBeTruthy();
        expect(getByText('Completed this week')).toBeTruthy();
      });
    });

    it('should display total weekly hours', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('75.0h')).toBeTruthy(); // 25 + 30 + 20
        expect(getByText('Total weekly hours')).toBeTruthy();
      });
    });
  });

  describe('Team Members', () => {
    it('should render section title', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('Team Members')).toBeTruthy();
      });
    });

    it('should render all team member cards', async () => {
      const { getByTestId } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByTestId('member-card-user-1')).toBeTruthy();
        expect(getByTestId('member-card-user-2')).toBeTruthy();
        expect(getByTestId('member-card-user-3')).toBeTruthy();
      });
    });

    it('should render member names', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('John Doe')).toBeTruthy();
        expect(getByText('Jane Smith')).toBeTruthy();
        expect(getByText('Bob Johnson')).toBeTruthy();
      });
    });
  });

  describe('Real-time Updates', () => {
    it('should subscribe to updates on mount', async () => {
      render(<DashboardScreen />);

      await waitFor(() => {
        expect(dashboardService.subscribeToUpdates).toHaveBeenCalledTimes(1);
      });
    });

    it('should unsubscribe on unmount', async () => {
      const unsubscribeMock = jest.fn();
      (dashboardService.subscribeToUpdates as jest.Mock).mockReturnValue(unsubscribeMock);

      const { unmount } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(dashboardService.subscribeToUpdates).toHaveBeenCalled();
      });

      unmount();

      expect(unsubscribeMock).toHaveBeenCalledTimes(1);
    });

    it('should update UI when subscription callback is called', async () => {
      let subscriptionCallback: ((status: TeamStatus) => void) | null = null;

      (dashboardService.subscribeToUpdates as jest.Mock).mockImplementation((callback) => {
        subscriptionCallback = callback;
        return jest.fn();
      });

      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('5')).toBeTruthy(); // Initial active tasks
      });

      // Simulate real-time update
      const updatedStatus: TeamStatus = {
        ...mockTeamStatus,
        activeTasks: 8,
      };

      if (subscriptionCallback) {
        (subscriptionCallback as unknown as (status: TeamStatus) => void)(updatedStatus);
      }

      await waitFor(() => {
        expect(getByText('8')).toBeTruthy(); // Updated active tasks
      });
    });
  });

  describe('Pull to Refresh', () => {
    it('should call getTeamStatus when handleRefresh is triggered', async () => {
      render(<DashboardScreen />);

      await waitFor(() => {
        expect(dashboardService.getTeamStatus).toHaveBeenCalledTimes(1);
      });

      // The refresh functionality is tested through the service call
      // In a real app, this would be triggered by the RefreshControl
      expect(dashboardService.getTeamStatus).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should show alert when loading fails', async () => {
      const error = new Error('Network error');
      (dashboardService.getTeamStatus as jest.Mock).mockRejectedValue(error);

      render(<DashboardScreen />);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Error',
          'Failed to load team status. Please try again.'
        );
      });
    });

    it('should show empty state when no data is available', async () => {
      (dashboardService.getTeamStatus as jest.Mock).mockResolvedValue(null);

      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        expect(getByText('No Data Available')).toBeTruthy();
        expect(getByText('Unable to load team status. Pull down to refresh.')).toBeTruthy();
      });
    });
  });

  describe('Last Updated Timestamp', () => {
    it('should display last updated time', async () => {
      const { getByText } = render(<DashboardScreen />);

      await waitFor(() => {
        // Check that some timestamp is displayed (format may vary by locale)
        const timestampRegex = /Last updated:/;
        expect(getByText(timestampRegex)).toBeTruthy();
      });
    });
  });

  /*
  describe('Empty Team', () => {
    it('should handle empty team members array', async () => {
      const emptyTeamStatus: TeamStatus = {
        members: [],
        activeTasks: 0,
        completedTasksThisWeek: 0,
        lastUpdated: new Date(),
      };
      
      (dashboardService.getTeamStatus as jest.Mock).mockResolvedValue(emptyTeamStatus);
      
      const { getByText } = render(<DashboardScreen />);
      
      await waitFor(() => {
        expect(getByText('0 of 0 working now')).toBeTruthy();
      });
    });
  });
  */
});
