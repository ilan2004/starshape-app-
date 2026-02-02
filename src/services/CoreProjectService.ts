/**
 * Core Project Service for Starshape Team Manager
 * Manages core projects and derives progress from task completion.
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import {
  CoreProject,
  CoreProjectWithProgress,
  DbCoreProject,
  CreateCoreProjectInput,
} from '../types/coreProject';
import { taskService } from './TaskService';
import { TaskStatus } from '../types/task';

function mapDbToCoreProject(row: DbCoreProject): CoreProject {
  return {
    id: row.id,
    name: row.name,
    deadline: row.deadline ? new Date(row.deadline) : null,
    createdBy: row.created_by ?? null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export class CoreProjectService {
  /**
   * Get all core projects with progress (completed/total tasks).
   */
  async getCoreProjects(): Promise<CoreProjectWithProgress[]> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    const { data: rows, error } = await supabase
      .from('core_projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch core projects: ${error.message}`);
    }

    if (!rows || rows.length === 0) {
      return [];
    }

    const withProgress: CoreProjectWithProgress[] = [];
    for (const row of rows as DbCoreProject[]) {
      const project = mapDbToCoreProject(row);
      const { totalTasks, completedTasks } = await this.getTaskCounts(project.id);
      const progress = totalTasks === 0 ? 0 : completedTasks / totalTasks;
      withProgress.push({
        ...project,
        progress,
        totalTasks,
        completedTasks,
      });
    }
    return withProgress;
  }

  /**
   * Get a single core project by id with progress.
   */
  async getCoreProjectWithProgress(id: string): Promise<CoreProjectWithProgress | null> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    const { data: row, error } = await supabase
      .from('core_projects')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !row) {
      return null;
    }

    const project = mapDbToCoreProject(row as DbCoreProject);
    const { totalTasks, completedTasks } = await this.getTaskCounts(id);
    const progress = totalTasks === 0 ? 0 : completedTasks / totalTasks;
    return {
      ...project,
      progress,
      totalTasks,
      completedTasks,
    };
  }

  /**
   * Get task counts for a core project (total and completed).
   */
  private async getTaskCounts(projectId: string): Promise<{ totalTasks: number; completedTasks: number }> {
    const tasks = await taskService.getTasks({ projectId });
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
    return { totalTasks, completedTasks };
  }

  /**
   * Create a new core project.
   */
  async createCoreProject(input: CreateCoreProjectInput): Promise<CoreProject> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    if (!input.name || input.name.trim().length === 0) {
      throw new Error('Validation error: Project name is required');
    }

    const { data, error } = await supabase
      .from('core_projects')
      .insert({
        name: input.name.trim(),
        deadline: input.deadline ? input.deadline.toISOString() : null,
        created_by: currentUser.id,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create core project: ${error.message}`);
    }

    if (!data) {
      throw new Error('Failed to create core project: No data returned');
    }

    return mapDbToCoreProject(data as DbCoreProject);
  }

  /**
   * Get tasks for a core project (delegates to TaskService with projectId filter).
   */
  async getTasksByProjectId(projectId: string) {
    return taskService.getTasks({ projectId });
  }
}

export const coreProjectService = new CoreProjectService();
