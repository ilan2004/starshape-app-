/**
 * Task type definitions for Starshape Team Manager
 * 
 * Defines types for task management including tasks, comments, and related enums.
 */

/**
 * Task type enum
 * Defines the visibility scope of a task
 */
export enum TaskType {
  TEAM = 'team',
  PROJECT = 'project',
  PERSONAL = 'personal',
}

/**
 * Priority level enum
 * Defines the urgency classification of a task
 */
export enum PriorityLevel {
  URGENT = 'urgent',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

/**
 * Task status enum
 * Defines the current state of a task
 */
export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

/**
 * Task interface
 * Represents a task in the system
 */
export interface Task {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  projectId: string | null;
  ownerId: string | null;
  owner?: { id: string; name: string };
  createdBy: string;
  priority: PriorityLevel;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

/**
 * Database task record
 * Represents a task as stored in the database
 */
export interface DbTask {
  id: string;
  title: string;
  description: string;
  type: string;
  project_id: string | null;
  owner_id: string | null;
  owner?: { id: string; name: string }; // For joined queries
  created_by: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

/**
 * Create task input
 * Data required to create a new task
 */
export interface CreateTaskInput {
  title: string;
  description: string;
  type: TaskType;
  projectId?: string;
  ownerId?: string;
  priority: PriorityLevel;
}

/**
 * Update task input
 * Data that can be updated on an existing task
 */
export interface UpdateTaskInput {
  title?: string;
  description?: string;
  ownerId?: string;
  priority?: PriorityLevel;
  status?: TaskStatus;
}

/**
 * Task filter
 * Criteria for filtering tasks
 */
export interface TaskFilter {
  type?: TaskType;
  projectId?: string;
  ownerId?: string;
  status?: TaskStatus;
  priority?: PriorityLevel;
}

/**
 * Comment interface
 * Represents a comment on a task
 */
export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: Date;
}

/**
 * Database comment record
 * Represents a comment as stored in the database
 */
export interface DbComment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

/**
 * Create comment input
 * Data required to create a new comment
 */
export interface CreateCommentInput {
  content: string;
}
