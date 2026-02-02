/**
 * Dashboard Service for Starshape Team Manager
 * 
 * Provides team status information including member work status,
 * task counts, and weekly hours aggregation with real-time updates.
 * 
 * Requirements:
 * - 5.1: Display current work status of all team members
 * - 5.2: Display count of active team tasks
 * - 5.3: Display count of completed team tasks for current week
 * - 5.4: Update dashboard in real-time when work status changes
 * - 5.5: Update dashboard in real-time when task status changes
 * - 5.6: Display total work hours for each team member for current week
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import { TimeTrackingService } from './TimeTrackingService';
import type { TeamStatus, MemberStatus } from '../types/dashboard';
import { TaskType, TaskStatus } from '../types/task';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * DashboardService class
 * Provides methods to retrieve team status and subscribe to real-time updates
 */
export class DashboardService {
  private subscriptions: RealtimeChannel[] = [];

  /**
   * Get current team status including all members, task counts, and weekly hours
   * 
   * @returns Promise resolving to TeamStatus object
   * @throws Error if user is not authenticated or retrieval fails
   * 
   * Validates: Requirements 5.1, 5.2, 5.3, 5.6
   */
  async getTeamStatus(): Promise<TeamStatus> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Get all users
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .order('name', { ascending: true });

      if (usersError) {
        throw new Error(`Failed to fetch users: ${usersError.message}`);
      }

      if (!usersData || usersData.length === 0) {
        throw new Error('No users found');
      }

      // Get member statuses for all users
      const memberStatuses = await Promise.all(
        usersData.map(async (user) => {
          return await this.getMemberStatus(user.id, user.name);
        })
      );

      // Get active team tasks count (tasks with status TODO or IN_PROGRESS)
      const { count: activeTasksCount, error: activeTasksError } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('type', TaskType.TEAM)
        .in('status', [TaskStatus.TODO, TaskStatus.IN_PROGRESS]);

      if (activeTasksError) {
        throw new Error(`Failed to fetch active tasks: ${activeTasksError.message}`);
      }

      const activeTasks = activeTasksCount || 0;

      // Get completed team tasks for current week
      const weekStart = this.getWeekStart(new Date());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const { count: completedTasksCount, error: completedTasksError } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('type', TaskType.TEAM)
        .eq('status', TaskStatus.COMPLETED)
        .gte('completed_at', weekStart.toISOString())
        .lt('completed_at', weekEnd.toISOString());

      if (completedTasksError) {
        throw new Error(`Failed to fetch completed tasks: ${completedTasksError.message}`);
      }

      const completedTasksThisWeek = completedTasksCount || 0;

      return {
        members: memberStatuses,
        activeTasks,
        completedTasksThisWeek,
        lastUpdated: new Date(),
      };
    } catch (error) {
      console.error('Error fetching team status:', error);
      throw error;
    }
  }

  /**
   * Subscribe to real-time updates for team status
   * Listens to changes in work_sessions and tasks tables
   * 
   * @param callback - Function to call when updates occur
   * @returns Unsubscribe function to stop listening to updates
   * 
   * Validates: Requirements 5.4, 5.5
   */
  subscribeToUpdates(callback: (status: TeamStatus) => void): () => void {
    // Subscribe to work_sessions changes
    const workSessionsChannel = supabase
      .channel('work_sessions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'work_sessions',
        },
        async () => {
          try {
            const status = await this.getTeamStatus();
            callback(status);
          } catch (error) {
            console.error('Error fetching team status after work session change:', error);
          }
        }
      )
      .subscribe();

    // Subscribe to tasks changes (only team tasks)
    const tasksChannel = supabase
      .channel('tasks_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `type=eq.${TaskType.TEAM}`,
        },
        async () => {
          try {
            const status = await this.getTeamStatus();
            callback(status);
          } catch (error) {
            console.error('Error fetching team status after task change:', error);
          }
        }
      )
      .subscribe();

    // Store subscriptions for cleanup
    this.subscriptions.push(workSessionsChannel, tasksChannel);

    // Return unsubscribe function
    return () => {
      workSessionsChannel.unsubscribe();
      tasksChannel.unsubscribe();
      
      // Remove from subscriptions array
      this.subscriptions = this.subscriptions.filter(
        (sub) => sub !== workSessionsChannel && sub !== tasksChannel
      );
    };
  }

  /**
   * Get status for a single team member
   * 
   * @param userId - The user ID
   * @param userName - The user name
   * @returns Promise resolving to MemberStatus object
   * @throws Error if retrieval fails
   * 
   * Validates: Requirements 5.1, 5.6
   */
  private async getMemberStatus(userId: string, userName: string): Promise<MemberStatus> {
    try {
      // Get work status (check for active session)
      const { data: activeSessionData, error: activeSessionError } = await supabase
        .from('work_sessions')
        .select('start_time')
        .eq('user_id', userId)
        .is('end_time', null)
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (activeSessionError) {
        throw new Error(`Failed to fetch active session: ${activeSessionError.message}`);
      }

      const isWorking = !!activeSessionData;
      const currentSessionStart = activeSessionData
        ? new Date(activeSessionData.start_time)
        : null;

      // Get weekly hours
      const weekStart = this.getWeekStart(new Date());
      const weeklyHours = await TimeTrackingService.getWeeklyHours(userId, weekStart);

      return {
        userId,
        name: userName,
        isWorking,
        weeklyHours,
        currentSessionStart,
      };
    } catch (error) {
      console.error(`Error fetching member status for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Get the start of the current week (Sunday at 00:00:00)
   * 
   * @param date - The reference date
   * @returns Date object representing the start of the week
   */
  private getWeekStart(date: Date): Date {
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay()); // Go back to Sunday
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  }

  /**
   * Cleanup all active subscriptions
   * Should be called when the service is no longer needed
   */
  cleanup(): void {
    this.subscriptions.forEach((channel) => {
      channel.unsubscribe();
    });
    this.subscriptions = [];
  }
}

// Export singleton instance
export const dashboardService = new DashboardService();
