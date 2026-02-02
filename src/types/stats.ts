/**
 * Stats types for Starshape Team Manager
 * Team analytics: least working, hours per day, most tasks completed.
 */

export interface MemberHours {
  userId: string;
  name: string;
  dailyHours: number;
  weeklyHours: number;
}

export interface TasksCompletedByMember {
  userId: string;
  name: string;
  completedCount: number;
}

export interface TeamStats {
  /** Member with minimum weekly hours (least working) */
  leastWorking: MemberHours | null;
  /** Hours per member for a given day (and weekly for context) */
  memberHours: MemberHours[];
  /** Member(s) with most completed tasks (this week or all-time) */
  mostTasksCompleted: TasksCompletedByMember[];
}
