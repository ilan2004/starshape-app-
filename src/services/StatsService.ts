/**
 * Stats Service for Starshape Team Manager
 * Team analytics: least working person, hours per day per person, most tasks completed.
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import { TimeTrackingService } from './TimeTrackingService';
import type { MemberHours, TasksCompletedByMember } from '../types/stats';

function getWeekStart(d: Date): Date {
  const date = new Date(d);
  date.setDate(date.getDate() - date.getDay());
  date.setHours(0, 0, 0, 0);
  return date;
}

export class StatsService {
  /**
   * Get all users (id, name) for the team.
   */
  private async getTeamUsers(): Promise<{ id: string; name: string }[]> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }
    const { data, error } = await supabase
      .from('users')
      .select('id, name')
      .order('name', { ascending: true });
    if (error) throw new Error(`Failed to fetch users: ${error.message}`);
    return (data ?? []).map((r: { id: string; name: string }) => ({ id: r.id, name: r.name }));
  }

  /**
   * Get hours per person for a given day (and current week).
   * Returns list of member hours for the date; least working is the one with min weekly hours.
   */
  async getTeamDailyHours(date: Date): Promise<MemberHours[]> {
    const users = await this.getTeamUsers();
    const weekStart = getWeekStart(date);
    const results: MemberHours[] = await Promise.all(
      users.map(async (user) => {
        const dailyHours = await TimeTrackingService.getDailyHours(user.id, date);
        const weeklyHours = await TimeTrackingService.getWeeklyHours(user.id, weekStart);
        return {
          userId: user.id,
          name: user.name,
          dailyHours,
          weeklyHours,
        };
      })
    );
    return results;
  }

  /**
   * Get the least working member by weekly hours (minimum).
   */
  async getLeastWorkingMember(): Promise<MemberHours | null> {
    const members = await this.getTeamDailyHours(new Date());
    if (members.length === 0) return null;
    let min = members[0];
    for (const m of members) {
      if (m.weeklyHours < min.weeklyHours) min = m;
    }
    return min;
  }

  /**
   * Get completed task counts per owner (who did the most tasks).
   * Uses current week by default.
   */
  async getMostTasksCompleted(useCurrentWeek: boolean = true): Promise<TasksCompletedByMember[]> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }
    let query = supabase
      .from('tasks')
      .select('owner_id')
      .eq('status', 'completed')
      .not('owner_id', 'is', null);
    if (useCurrentWeek) {
      const weekStart = getWeekStart(new Date());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      query = query
        .gte('completed_at', weekStart.toISOString())
        .lt('completed_at', weekEnd.toISOString());
    }
    const { data: tasks, error } = await query;
    if (error) throw new Error(`Failed to fetch tasks: ${error.message}`);
    const countByOwner: Record<string, number> = {};
    for (const t of tasks ?? []) {
      const ownerId = (t as { owner_id: string }).owner_id;
      if (ownerId) countByOwner[ownerId] = (countByOwner[ownerId] ?? 0) + 1;
    }
    const users = await this.getTeamUsers();
    const userNames: Record<string, string> = {};
    users.forEach((u) => { userNames[u.id] = u.name; });
    const result: TasksCompletedByMember[] = Object.entries(countByOwner).map(([userId, completedCount]) => ({
      userId,
      name: userNames[userId] ?? userId,
      completedCount,
    }));
    result.sort((a, b) => b.completedCount - a.completedCount);
    return result;
  }
  /**
   * Calculate MVP based on tasks and hours.
   * Score = (completedTasks * 10) + (hoursWorked * 5)
   */
  async getMVP(timeframe: 'day' | 'week'): Promise<{ user: { id: string; name: string }; score: number; tasks: number; hours: number } | null> {
    const users = await this.getTeamUsers();

    // Define time range
    const now = new Date();
    const start = new Date(now);
    const end = new Date(now);

    if (timeframe === 'day') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else {
      const day = start.getDay();
      const diff = start.getDate() - day; // Adjust when day is Sunday
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(diff + 6);
      end.setHours(23, 59, 59, 999);
    }

    const scores = await Promise.all(users.map(async (user) => {
      // Get hours
      let hours = 0;
      if (timeframe === 'day') {
        hours = await TimeTrackingService.getDailyHours(user.id, start);
      } else {
        hours = await TimeTrackingService.getWeeklyHours(user.id, start);
      }

      // Get completed tasks count
      const { count, error } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('owner_id', user.id)
        .eq('status', 'completed')
        .gte('completed_at', start.toISOString())
        .lte('completed_at', end.toISOString());

      if (error) {
        console.error('Error fetching tasks for MVP:', error);
        return { user, score: 0, tasks: 0, hours: 0 };
      }

      const tasks = count || 0;
      // Formula: (Tasks * 10) + (Hours * 5)
      const score = (tasks * 10) + (hours * 5);

      return { user, score, tasks, hours };
    }));

    if (scores.length === 0) return null;

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);
    return scores[0];
  }

  /**
   * Get data for team performance graph (Tasks vs Members)
   */
  async getTeamStatsGraphData(): Promise<{ labels: string[]; data: number[] }> {
    // We will show tasks completed this week per member
    const mostTasks = await this.getMostTasksCompleted(true);
    // To ensure all members are shown (even with 0 tasks), we merge with full user list if needed.
    // But getMostTasksCompleted currently returns only those with tasks? 
    // Let's modify getMostTasksCompleted to include 0s or just do it here.
    // Actually getMostTasksCompleted iterates all tasks and counts them. 
    // Better to just reuse getMostTasksCompleted logic but ensure 0s are handled or just top N.
    // Let's take top 5 for the graph to avoid overcrowding.

    const top5 = mostTasks.slice(0, 5);
    return {
      labels: top5.map(m => m.name.split(' ')[0]), // First name only
      data: top5.map(m => m.completedCount)
    };
  }

  /**
   * Get data for team hours graph (Hours vs Members)
   */
  async getTeamHoursGraphData(): Promise<{ labels: string[]; data: number[] }> {
    const members = await this.getTeamDailyHours(new Date());
    // Sort by weekly hours descending
    members.sort((a, b) => b.weeklyHours - a.weeklyHours);

    const top5 = members.slice(0, 5);
    return {
      labels: top5.map(m => m.name.split(' ')[0]),
      data: top5.map(m => m.weeklyHours)
    };
  }

  /**
   * Get important aggregated stats for the team
   */
  async getImportantStats(): Promise<{
    totalTasksCompletedWeek: number;
    avgTasksPerMember: number;
    totalHoursWeek: number;
    avgHoursPerMember: number;
  }> {
    const users = await this.getTeamUsers();
    if (users.length === 0) {
      return { totalTasksCompletedWeek: 0, avgTasksPerMember: 0, totalHoursWeek: 0, avgHoursPerMember: 0 };
    }

    const weekStart = getWeekStart(new Date());

    // Total Tasks
    const { count: totalTasks, error: taskError } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed')
      .gte('completed_at', weekStart.toISOString());

    if (taskError) console.error(taskError);
    const safeTotalTasks = totalTasks || 0;

    // Total Hours
    let totalHours = 0;
    for (const user of users) {
      totalHours += await TimeTrackingService.getWeeklyHours(user.id, weekStart);
    }

    return {
      totalTasksCompletedWeek: safeTotalTasks,
      avgTasksPerMember: safeTotalTasks / users.length,
      totalHoursWeek: totalHours,
      avgHoursPerMember: totalHours / users.length,
    };
  }
}

export const statsService = new StatsService();
