/**
 * Core project type definitions for Starshape Team Manager
 * Core projects group project tasks; progress is derived from completed tasks.
 */

export interface CoreProject {
  id: string;
  name: string;
  deadline: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CoreProjectWithProgress extends CoreProject {
  /** 0-1, completed tasks / total tasks for this project */
  progress: number;
  totalTasks: number;
  completedTasks: number;
}

export interface DbCoreProject {
  id: string;
  name: string;
  deadline: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCoreProjectInput {
  name: string;
  deadline?: Date | null;
}
