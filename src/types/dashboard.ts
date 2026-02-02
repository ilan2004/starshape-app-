/**
 * Dashboard Types for Starshape Team Manager
 * 
 * Type definitions for the dashboard module that displays team status,
 * task counts, and weekly hours for all team members.
 * 
 * Requirements:
 * - 5.1: Display current work status of all team members
 * - 5.2: Display count of active team tasks
 * - 5.3: Display count of completed team tasks for current week
 * - 5.4: Update dashboard in real-time when work status changes
 * - 5.5: Update dashboard in real-time when task status changes
 * - 5.6: Display total work hours for each team member for current week
 */

/**
 * Team status information for the dashboard
 * Contains aggregated data about team members and tasks
 */
export interface TeamStatus {
  members: MemberStatus[];
  activeTasks: number;
  completedTasksThisWeek: number;
  lastUpdated: Date;
}

/**
 * Individual team member status
 * Shows work status and weekly hours for a single team member
 */
export interface MemberStatus {
  userId: string;
  name: string;
  isWorking: boolean;
  weeklyHours: number;
  currentSessionStart: Date | null;
}
