/**
 * Task Service for Starshape Team Manager
 * 
 * Manages tasks with CRUD operations, filtering, and comment functionality.
 * Implements task visibility logic based on task type (team/project/personal).
 * 
 * Requirements:
 * - 3.1: Support creation of Team_Task, Project_Task, and Personal_Task types
 * - 3.2: Make Team_Task visible to all team members
 * - 3.3: Associate Project_Task with a specific project
 * - 3.4: Make Personal_Task visible only to the creating team member
 * - 3.5: Persist all tasks to Supabase immediately upon creation
 * - 3.6: Assign a unique identifier to each task
 * - 3.7: Allow team members to mark tasks as complete
 * - 3.8: Update task status in Supabase immediately
 * - 3.9: Allow assignment of a Task_Owner to any task
 * - 3.10: Allow setting a Priority_Level for any task
 * - 3.11: Allow team members to add comments to tasks
 * - 3.12: Persist comments to Supabase immediately
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import {
  Task,
  DbTask,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilter,
  Comment,
  DbComment,
  CreateCommentInput,
  TaskType,
  TaskStatus,
  PriorityLevel,
} from '../types/task';

/**
 * TaskService class
 * Provides CRUD operations for tasks with visibility control and comment support
 */
export class TaskService {
  /**
   * Create a new task
   * All authenticated users can create tasks
   * 
   * @param taskInput - The task data to create
   * @returns Promise resolving to the created task
   * @throws Error if user is not authenticated or creation fails
   * 
   * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.9, 3.10
   */
  async createTask(taskInput: CreateTaskInput): Promise<Task> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Validate input
      this.validateTaskInput(taskInput);

      // Validate project task has project ID
      if (taskInput.type === TaskType.PROJECT && !taskInput.projectId) {
        throw new Error('Validation error: Project tasks must have a project ID');
      }

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title: taskInput.title,
          description: taskInput.description,
          type: taskInput.type,
          project_id: taskInput.projectId || null,
          owner_id: taskInput.ownerId || null,
          created_by: currentUser.id,
          priority: taskInput.priority,
          status: TaskStatus.TODO,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create task: ${error.message}`);
      }

      if (!data) {
        throw new Error('Failed to create task: No data returned');
      }

      return this.mapDbTaskToTask(data as DbTask);
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  /**
   * Update an existing task
   * Users can update tasks they created or own
   * 
   * @param id - The ID of the task to update
   * @param updates - The fields to update
   * @returns Promise resolving to the updated task
   * @throws Error if user is not authorized, task not found, or update fails
   * 
   * Validates: Requirements 3.8, 3.9, 3.10
   */
  async updateTask(id: string, updates: UpdateTaskInput): Promise<Task> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Validate that at least one field is being updated
      if (
        updates.title === undefined &&
        updates.description === undefined &&
        updates.ownerId === undefined &&
        updates.priority === undefined &&
        updates.status === undefined
      ) {
        throw new Error('No fields to update');
      }

      // Validate input if provided
      if (updates.title !== undefined || updates.description !== undefined) {
        this.validateTaskInput(updates as CreateTaskInput, true);
      }

      // Check if user can update this task
      const existingTask = await this.getTaskById(id);
      if (!this.canUserModifyTask(currentUser.id, existingTask)) {
        throw new Error('Unauthorized: You can only update tasks you created or own');
      }

      // Build update object
      const updateData: any = {
        updated_at: new Date().toISOString(),
      };

      if (updates.title !== undefined) {
        updateData.title = updates.title;
      }
      if (updates.description !== undefined) {
        updateData.description = updates.description;
      }
      if (updates.ownerId !== undefined) {
        updateData.owner_id = updates.ownerId;
      }
      if (updates.priority !== undefined) {
        updateData.priority = updates.priority;
      }
      if (updates.status !== undefined) {
        updateData.status = updates.status;
      }

      const { data, error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update task: ${error.message}`);
      }

      if (!data) {
        throw new Error('Task not found');
      }

      return this.mapDbTaskToTask(data as DbTask);
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  }

  /**
   * Mark a task as complete
   * Users can complete tasks they created or own
   * 
   * @param id - The ID of the task to complete
   * @returns Promise resolving to the completed task
   * @throws Error if user is not authorized or completion fails
   * 
   * Validates: Requirements 3.7, 3.8
   */
  async completeTask(id: string): Promise<Task> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Check if user can complete this task
      const existingTask = await this.getTaskById(id);
      if (!this.canUserModifyTask(currentUser.id, existingTask)) {
        throw new Error('Unauthorized: You can only complete tasks you created or own');
      }

      const { data, error } = await supabase
        .from('tasks')
        .update({
          status: TaskStatus.COMPLETED,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to complete task: ${error.message}`);
      }

      if (!data) {
        throw new Error('Task not found');
      }

      return this.mapDbTaskToTask(data as DbTask);
    } catch (error) {
      console.error('Error completing task:', error);
      throw error;
    }
  }

  /**
   * Delete a task
   * Users can delete tasks they created
   * 
   * @param id - The ID of the task to delete
   * @returns Promise that resolves when deletion is complete
   * @throws Error if user is not authorized or deletion fails
   * 
   * Validates: Requirements 3.5, 3.8
   */
  async deleteTask(id: string): Promise<void> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Check if user can delete this task (only creator can delete)
      const existingTask = await this.getTaskById(id);
      if (existingTask.createdBy !== currentUser.id) {
        throw new Error('Unauthorized: You can only delete tasks you created');
      }

      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) {
        throw new Error(`Failed to delete task: ${error.message}`);
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }

  /**
   * Get tasks with optional filtering
   * Returns tasks based on visibility rules:
   * - Team tasks: visible to all users
   * - Project tasks: visible to all users (project membership not implemented yet)
   * - Personal tasks: visible only to creator
   * 
   * @param filter - Optional filter criteria
   * @returns Promise resolving to array of tasks
   * @throws Error if retrieval fails
   * 
   * Validates: Requirements 3.2, 3.3, 3.4
   */
  async getTasks(filter?: TaskFilter): Promise<Task[]> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      let query = supabase.from('tasks').select('*, owner:users!owner_id(id, name)');

      // Apply visibility rules
      // User can see:
      // 1. All team tasks
      // 2. All project tasks (for now, until project membership is implemented)
      // 3. Personal tasks they created
      // 4. Tasks they own
      query = query.or(
        `type.eq.${TaskType.TEAM},type.eq.${TaskType.PROJECT},and(type.eq.${TaskType.PERSONAL},created_by.eq.${currentUser.id}),owner_id.eq.${currentUser.id}`
      );

      // Apply filters
      if (filter?.type) {
        query = query.eq('type', filter.type);
      }
      if (filter?.projectId) {
        query = query.eq('project_id', filter.projectId);
      }
      if (filter?.ownerId) {
        query = query.eq('owner_id', filter.ownerId);
      }
      if (filter?.status) {
        query = query.eq('status', filter.status);
      }
      if (filter?.priority) {
        query = query.eq('priority', filter.priority);
      }

      // Order by creation date (newest first)
      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch tasks: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      return data.map((dbTask: DbTask) => this.mapDbTaskToTask(dbTask));
    } catch (error) {
      console.error('Error fetching tasks:', error);
      throw error;
    }
  }

  /**
   * Add a comment to a task
   * Users can comment on tasks they can view
   * 
   * @param taskId - The ID of the task to comment on
   * @param comment - The comment data
   * @returns Promise resolving to the created comment
   * @throws Error if user is not authorized or creation fails
   * 
   * Validates: Requirements 3.11, 3.12
   */
  async addComment(taskId: string, comment: CreateCommentInput): Promise<Comment> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Validate comment content
      if (!comment.content || comment.content.trim().length === 0) {
        throw new Error('Validation error: Comment content is required');
      }

      if (comment.content.length > 5000) {
        throw new Error('Validation error: Comment must be 5000 characters or less');
      }

      // Check if user can view this task (and therefore comment on it)
      const task = await this.getTaskById(taskId);
      if (!this.canUserViewTask(currentUser.id, task)) {
        throw new Error('Unauthorized: You can only comment on tasks you can view');
      }

      const { data, error } = await supabase
        .from('comments')
        .insert({
          task_id: taskId,
          user_id: currentUser.id,
          content: comment.content,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to add comment: ${error.message}`);
      }

      if (!data) {
        throw new Error('Failed to add comment: No data returned');
      }

      return this.mapDbCommentToComment(data as DbComment);
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  }

  /**
   * Get a task by ID
   * Private helper method for internal use
   * 
   * @param id - The task ID
   * @returns Promise resolving to the task
   * @throws Error if task not found
   */
  private async getTaskById(id: string): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*, owner:users!owner_id(id, name)')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new Error('Task not found');
    }

    return this.mapDbTaskToTask(data as DbTask);
  }

  /**
   * Check if a user can view a task based on visibility rules
   * 
   * @param userId - The user ID
   * @param task - The task to check
   * @returns True if user can view the task
   */
  private canUserViewTask(userId: string, task: Task): boolean {
    // Team tasks are visible to all
    if (task.type === TaskType.TEAM) {
      return true;
    }

    // Project tasks are visible to all (for now)
    if (task.type === TaskType.PROJECT) {
      return true;
    }

    // Personal tasks are only visible to creator
    if (task.type === TaskType.PERSONAL) {
      return task.createdBy === userId;
    }

    // Tasks owned by user are visible
    if (task.ownerId === userId) {
      return true;
    }

    return false;
  }

  /**
   * Check if a user can modify a task
   * Users can modify tasks they created or own
   * 
   * @param userId - The user ID
   * @param task - The task to check
   * @returns True if user can modify the task
   */
  private canUserModifyTask(userId: string, task: Task): boolean {
    return task.createdBy === userId || task.ownerId === userId;
  }

  /**
   * Validate task input data
   * 
   * @param input - The task input to validate
   * @param isPartial - Whether this is a partial update (allows undefined fields)
   * @throws Error if validation fails
   */
  private validateTaskInput(input: CreateTaskInput, isPartial: boolean = false): void {
    if (!isPartial) {
      if (!input.title || input.title.trim().length === 0) {
        throw new Error('Validation error: Title is required');
      }
      if (!input.description || input.description.trim().length === 0) {
        throw new Error('Validation error: Description is required');
      }
      if (!input.type) {
        throw new Error('Validation error: Type is required');
      }
      if (!input.priority) {
        throw new Error('Validation error: Priority is required');
      }
    } else {
      if (input.title !== undefined && input.title.trim().length === 0) {
        throw new Error('Validation error: Title cannot be empty');
      }
      if (input.description !== undefined && input.description.trim().length === 0) {
        throw new Error('Validation error: Description cannot be empty');
      }
    }

    // Length validations
    if (input.title && input.title.length > 200) {
      throw new Error('Validation error: Title must be 200 characters or less');
    }
    if (input.description && input.description.length > 2000) {
      throw new Error('Validation error: Description must be 2000 characters or less');
    }

    // Enum validations
    if (input.type && !Object.values(TaskType).includes(input.type)) {
      throw new Error('Validation error: Invalid task type');
    }
    if (input.priority && !Object.values(PriorityLevel).includes(input.priority)) {
      throw new Error('Validation error: Invalid priority level');
    }
  }

  /**
   * Map database task record to Task type
   * 
   * @param dbTask - Database task record
   * @returns Task object
   */
  private mapDbTaskToTask(dbTask: DbTask): Task {
    return {
      id: dbTask.id,
      title: dbTask.title,
      description: dbTask.description,
      type: dbTask.type as TaskType,
      projectId: dbTask.project_id,
      ownerId: dbTask.owner_id,
      createdBy: dbTask.created_by,
      priority: dbTask.priority as PriorityLevel,
      status: dbTask.status as TaskStatus,
      createdAt: new Date(dbTask.created_at),
      updatedAt: new Date(dbTask.updated_at),
      completedAt: dbTask.completed_at ? new Date(dbTask.completed_at) : null,
      owner: dbTask.owner,
    };
  }

  /**
   * Map database comment record to Comment type
   * 
   * @param dbComment - Database comment record
   * @returns Comment object
   */
  private mapDbCommentToComment(dbComment: DbComment): Comment {
    return {
      id: dbComment.id,
      taskId: dbComment.task_id,
      userId: dbComment.user_id,
      content: dbComment.content,
      createdAt: new Date(dbComment.created_at),
    };
  }
}

// Export singleton instance
export const taskService = new TaskService();
