export interface WorkSession {
  id: string;
  userId: string;
  startTime: Date;
  endTime: Date | null;
  duration: number | null; // in minutes
  createdAt: Date;
}

export interface ThresholdStatus {
  dailyHours: number;
  dailyThreshold: number;
  dailyMet: boolean;
  weeklyHours: number;
  weeklyThreshold: number;
  weeklyMet: boolean;
}

export interface WorkStatus {
  userId: string;
  isWorking: boolean;
  currentSessionStart: Date | null;
  lastUpdated: Date;
}

export interface CreateWorkSessionInput {
  userId: string;
  startTime: Date;
}

export interface EndWorkSessionInput {
  sessionId: string;
  endTime: Date;
}
