import { supabase } from '@/config/supabase';
import { authService } from './AuthService';
import type {
  WorkSession,
  ThresholdStatus,
  WorkStatus,
} from '@/types/timeTracking';

export class TimeTrackingService {
  private static readonly DAILY_THRESHOLD = 8 * 60; // 8 hours in minutes
  private static readonly WEEKLY_THRESHOLD = 40 * 60; // 40 hours in minutes

  /**
   * Start a new work session for the current user
   * Validates that no active session exists
   */
  static async startWorkSession(): Promise<WorkSession> {
    const user = authService.getCurrentUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Check for existing active session
    const activeSession = await this.getCurrentSession();
    if (activeSession) {
      throw new Error('Active session exists');
    }

    const startTime = new Date();

    const { data, error } = await supabase
      .from('work_sessions')
      .insert({
        user_id: user.id,
        start_time: startTime.toISOString(),
        end_time: null,
        duration: null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to start work session: ${error.message}`);
    }

    return this.mapToWorkSession(data);
  }

  /**
   * End the current active work session
   * Calculates duration and updates the session
   */
  static async endWorkSession(): Promise<WorkSession> {
    const user = authService.getCurrentUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    const activeSession = await this.getCurrentSession();
    if (!activeSession) {
      throw new Error('No active session found');
    }

    const endTime = new Date();

    const { data, error } = await supabase
      .from('work_sessions')
      .update({
        // Let the database trigger calculate duration to ensure it always
        // matches the check constraint (valid_duration) and stays positive.
        end_time: endTime.toISOString(),
      })
      .eq('id', activeSession.id)
      .select()
      .single();

    if (error) {
      // Provide a clearer message when the DB check constraint fails
      if (error.message.includes('valid_duration')) {
        throw new Error(
          'Failed to end work session: the recorded duration was invalid. Please wait a few seconds before stopping your session and ensure your device time is correct.'
        );
      }

      throw new Error(`Failed to end work session: ${error.message}`);
    }

    return this.mapToWorkSession(data);
  }

  /**
   * Get the current active work session for the user
   */
  static async getCurrentSession(): Promise<WorkSession | null> {
    const user = authService.getCurrentUser();
    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('user_id', user.id)
      .is('end_time', null)
      .order('start_time', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to get current session: ${error.message}`);
    }

    return data ? this.mapToWorkSession(data) : null;
  }

  /**
   * Calculate total work hours for a specific day
   */
  static async getDailyHours(userId: string, date: Date): Promise<number> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('work_sessions')
      .select('duration')
      .eq('user_id', userId)
      .gte('start_time', startOfDay.toISOString())
      .lte('start_time', endOfDay.toISOString())
      .not('duration', 'is', null);

    if (error) {
      throw new Error(`Failed to get daily hours: ${error.message}`);
    }

    if (!data || data.length === 0) {
      return 0;
    }

    const totalMinutes = data.reduce(
      (sum, session) => sum + (session.duration || 0),
      0
    );
    return totalMinutes / 60; // Convert to hours
  }

  /**
   * Calculate total work hours for a specific week
   */
  static async getWeeklyHours(
    userId: string,
    weekStart: Date
  ): Promise<number> {
    const startOfWeek = new Date(weekStart);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(weekStart);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    endOfWeek.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('work_sessions')
      .select('duration')
      .eq('user_id', userId)
      .gte('start_time', startOfWeek.toISOString())
      .lte('start_time', endOfWeek.toISOString())
      .not('duration', 'is', null);

    if (error) {
      throw new Error(`Failed to get weekly hours: ${error.message}`);
    }

    if (!data || data.length === 0) {
      return 0;
    }

    const totalMinutes = data.reduce(
      (sum, session) => sum + (session.duration || 0),
      0
    );
    return totalMinutes / 60; // Convert to hours
  }

  /**
   * Check if user meets daily and weekly thresholds
   */
  static async checkThresholds(userId: string): Promise<ThresholdStatus> {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)

    const dailyHours = await this.getDailyHours(userId, today);
    const weeklyHours = await this.getWeeklyHours(userId, weekStart);

    const dailyThreshold = this.DAILY_THRESHOLD / 60; // Convert to hours
    const weeklyThreshold = this.WEEKLY_THRESHOLD / 60; // Convert to hours

    return {
      dailyHours,
      dailyThreshold,
      dailyMet: dailyHours >= dailyThreshold,
      weeklyHours,
      weeklyThreshold,
      weeklyMet: weeklyHours >= weeklyThreshold,
    };
  }

  /**
   * Get work status for a user
   */
  static async getWorkStatus(userId: string): Promise<WorkStatus> {
    const { data, error } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('user_id', userId)
      .is('end_time', null)
      .order('start_time', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to get work status: ${error.message}`);
    }

    const isWorking = !!data;
    const currentSessionStart = data
      ? new Date(data.start_time)
      : null;

    return {
      userId,
      isWorking,
      currentSessionStart,
      lastUpdated: new Date(),
    };
  }

  /**
   * Map database record to WorkSession type
   */
  private static mapToWorkSession(data: any): WorkSession {
    return {
      id: data.id,
      userId: data.user_id,
      startTime: new Date(data.start_time),
      endTime: data.end_time ? new Date(data.end_time) : null,
      duration: data.duration,
      createdAt: new Date(data.created_at),
    };
  }
}
