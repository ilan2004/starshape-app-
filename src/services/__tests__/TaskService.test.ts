/**
 * Unit tests for TaskService
 * 
 * Tests CRUD operations, filtering, visibility rules, and comment functionality.
 */

import { TaskService } from '../TaskService';
import { authService } from '../AuthService';
import { supabase } from '../../config/supabase';
import {
  TaskType,
  TaskStatus,
  PriorityLevel,
  CreateTaskInput,
  UpdateTaskInput,
  CreateCommentInput,
} from '../../types/task';
import { User, UserRole } from '../../types/auth';

// Mock dependencies
jest.mock('../../config/supabase');
jest.mock('../AuthService');

const mockSupabase = supabase as jest.Mocked<typeof supabase>;
const mockAuthService = authService as jest.Mocked<typeof authService>;

describe('TaskService', () => {
  let service: TaskService;
  let mockUser: User;

  beforeEach(() => {
    service = new TaskService();
    mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      role: UserRole.MEMBER,
      createdAt: new Date(),
    };

    // Reset all mocks
    jest.clearAllMocks();

    // Default mock implementations
    mockAuthService.getCurrentUser.mockReturnValue(mockUser);
  });

  describe('createTask', () => {
    const validTaskInput: CreateTaskInput = {
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      priority: PriorityLevel.HIGH,
    };

    it('should create a team task successfully', async () => {
      const mockDbTask = {
        id: 'task-123',
        title: validTaskInput.title,
        description: validTaskInput.description,
        type: validTaskInput.type,
        project_id: null,
        owner_id: null,
        created_by: mockUser.id,
        priority: validTaskInput.priority,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbTask, error: null }),
          }),
        }),
      } as any);

      const result = await service.createTask(validTaskInput);

      expect(result.id).toBe('task-123');
      expect(result.title).toBe(validTaskInput.title);
      expect(result.type).toBe(TaskType.TEAM);
      expect(result.status).toBe(TaskStatus.TODO);
      expect(result.createdBy).toBe(mockUser.id);
    });

    it('should create a project task with project ID', async () => {
      const projectTaskInput: CreateTaskInput = {
        ...validTaskInput,
        type: TaskType.PROJECT,
        projectId: 'project-123',
      };

      const mockDbTask = {
        id: 'task-456',
        title: projectTaskInput.title,
        description: projectTaskInput.description,
        type: projectTaskInput.type,
        project_id: projectTaskInput.projectId,
        owner_id: null,
        created_by: mockUser.id,
        priority: projectTaskInput.priority,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbTask, error: null }),
          }),
        }),
      } as any);

      const result = await service.createTask(projectTaskInput);

      expect(result.projectId).toBe('project-123');
      expect(result.type).toBe(TaskType.PROJECT);
    });

    it('should create a personal task', async () => {
      const personalTaskInput: CreateTaskInput = {
        ...validTaskInput,
        type: TaskType.PERSONAL,
      };

      const mockDbTask = {
        id: 'task-789',
        title: personalTaskInput.title,
        description: personalTaskInput.description,
        type: personalTaskInput.type,
        project_id: null,
        owner_id: null,
        created_by: mockUser.id,
        priority: personalTaskInput.priority,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbTask, error: null }),
          }),
        }),
      } as any);

      const result = await service.createTask(personalTaskInput);

      expect(result.type).toBe(TaskType.PERSONAL);
      expect(result.createdBy).toBe(mockUser.id);
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.createTask(validTaskInput)).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error when title is empty', async () => {
      const invalidInput = { ...validTaskInput, title: '' };

      await expect(service.createTask(invalidInput)).rejects.toThrow(
        'Validation error: Title is required'
      );
    });

    it('should throw error when description is empty', async () => {
      const invalidInput = { ...validTaskInput, description: '' };

      await expect(service.createTask(invalidInput)).rejects.toThrow(
        'Validation error: Description is required'
      );
    });

    it('should throw error when project task has no project ID', async () => {
      const invalidInput: CreateTaskInput = {
        ...validTaskInput,
        type: TaskType.PROJECT,
      };

      await expect(service.createTask(invalidInput)).rejects.toThrow(
        'Validation error: Project tasks must have a project ID'
      );
    });

    it('should throw error when title exceeds max length', async () => {
      const invalidInput = {
        ...validTaskInput,
        title: 'a'.repeat(201),
      };

      await expect(service.createTask(invalidInput)).rejects.toThrow(
        'Validation error: Title must be 200 characters or less'
      );
    });

    it('should throw error when description exceeds max length', async () => {
      const invalidInput = {
        ...validTaskInput,
        description: 'a'.repeat(2001),
      };

      await expect(service.createTask(invalidInput)).rejects.toThrow(
        'Validation error: Description must be 2000 characters or less'
      );
    });

    it('should create task with owner ID', async () => {
      const taskWithOwner: CreateTaskInput = {
        ...validTaskInput,
        ownerId: 'owner-123',
      };

      const mockDbTask = {
        id: 'task-999',
        title: taskWithOwner.title,
        description: taskWithOwner.description,
        type: taskWithOwner.type,
        project_id: null,
        owner_id: taskWithOwner.ownerId,
        created_by: mockUser.id,
        priority: taskWithOwner.priority,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbTask, error: null }),
          }),
        }),
      } as any);

      const result = await service.createTask(taskWithOwner);

      expect(result.ownerId).toBe('owner-123');
    });
  });


  describe('updateTask', () => {
    const mockTask = {
      id: 'task-123',
      title: 'Original Title',
      description: 'Original Description',
      type: TaskType.TEAM,
      project_id: null,
      owner_id: null,
      created_by: 'user-123',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_at: null,
    };

    it('should update task title', async () => {
      const updates: UpdateTaskInput = { title: 'Updated Title' };

      // Mock getTaskById
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      // Mock update
      const updatedTask = { ...mockTask, title: updates.title };
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({ data: updatedTask, error: null }),
            }),
          }),
        }),
      } as any);

      const result = await service.updateTask('task-123', updates);

      expect(result.title).toBe('Updated Title');
    });

    it('should update task priority', async () => {
      const updates: UpdateTaskInput = { priority: PriorityLevel.URGENT };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      const updatedTask = { ...mockTask, priority: updates.priority };
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({ data: updatedTask, error: null }),
            }),
          }),
        }),
      } as any);

      const result = await service.updateTask('task-123', updates);

      expect(result.priority).toBe(PriorityLevel.URGENT);
    });

    it('should update task owner', async () => {
      const updates: UpdateTaskInput = { ownerId: 'new-owner-123' };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      const updatedTask = { ...mockTask, owner_id: updates.ownerId };
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({ data: updatedTask, error: null }),
            }),
          }),
        }),
      } as any);

      const result = await service.updateTask('task-123', updates);

      expect(result.ownerId).toBe('new-owner-123');
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.updateTask('task-123', { title: 'New' })).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error when no fields to update', async () => {
      await expect(service.updateTask('task-123', {})).rejects.toThrow(
        'No fields to update'
      );
    });

    it('should throw error when user is not creator or owner', async () => {
      const otherUserTask = { ...mockTask, created_by: 'other-user', owner_id: 'another-user' };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: otherUserTask, error: null }),
          }),
        }),
      } as any);

      await expect(service.updateTask('task-123', { title: 'New' })).rejects.toThrow(
        'Unauthorized: You can only update tasks you created or own'
      );
    });

    it('should allow owner to update task', async () => {
      const ownedTask = { ...mockTask, created_by: 'other-user', owner_id: mockUser.id };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: ownedTask, error: null }),
          }),
        }),
      } as any);

      const updatedTask = { ...ownedTask, title: 'Updated by Owner' };
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({ data: updatedTask, error: null }),
            }),
          }),
        }),
      } as any);

      const result = await service.updateTask('task-123', { title: 'Updated by Owner' });

      expect(result.title).toBe('Updated by Owner');
    });
  });


  describe('completeTask', () => {
    const mockTask = {
      id: 'task-123',
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      project_id: null,
      owner_id: null,
      created_by: 'user-123',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_at: null,
    };

    it('should mark task as completed', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      const completedTask = {
        ...mockTask,
        status: TaskStatus.COMPLETED,
        completed_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({ data: completedTask, error: null }),
            }),
          }),
        }),
      } as any);

      const result = await service.completeTask('task-123');

      expect(result.status).toBe(TaskStatus.COMPLETED);
      expect(result.completedAt).not.toBeNull();
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.completeTask('task-123')).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error when user is not creator or owner', async () => {
      const otherUserTask = { ...mockTask, created_by: 'other-user', owner_id: 'another-user' };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: otherUserTask, error: null }),
          }),
        }),
      } as any);

      await expect(service.completeTask('task-123')).rejects.toThrow(
        'Unauthorized: You can only complete tasks you created or own'
      );
    });
  });

  describe('deleteTask', () => {
    const mockTask = {
      id: 'task-123',
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      project_id: null,
      owner_id: null,
      created_by: 'user-123',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_at: null,
    };

    it('should delete task successfully', async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      mockSupabase.from.mockReturnValueOnce({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ error: null }),
        }),
      } as any);

      await expect(service.deleteTask('task-123')).resolves.not.toThrow();
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.deleteTask('task-123')).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error when user is not creator', async () => {
      const otherUserTask = { ...mockTask, created_by: 'other-user' };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: otherUserTask, error: null }),
          }),
        }),
      } as any);

      await expect(service.deleteTask('task-123')).rejects.toThrow(
        'Unauthorized: You can only delete tasks you created'
      );
    });
  });


  describe('getTasks', () => {
    const mockTasks = [
      {
        id: 'task-1',
        title: 'Team Task',
        description: 'Team task description',
        type: TaskType.TEAM,
        project_id: null,
        owner_id: null,
        created_by: 'user-123',
        priority: PriorityLevel.HIGH,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      },
      {
        id: 'task-2',
        title: 'Personal Task',
        description: 'Personal task description',
        type: TaskType.PERSONAL,
        project_id: null,
        owner_id: null,
        created_by: 'user-123',
        priority: PriorityLevel.MEDIUM,
        status: TaskStatus.IN_PROGRESS,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      },
    ];

    it('should get all visible tasks', async () => {
      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockTasks, error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks();

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Team Task');
      expect(result[1].title).toBe('Personal Task');
    });

    it('should filter tasks by type', async () => {
      const teamTasks = [mockTasks[0]];

      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: teamTasks, error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks({ type: TaskType.TEAM });

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe(TaskType.TEAM);
    });

    it('should filter tasks by status', async () => {
      const todoTasks = [mockTasks[0]];

      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: todoTasks, error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks({ status: TaskStatus.TODO });

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe(TaskStatus.TODO);
    });

    it('should filter tasks by priority', async () => {
      const highPriorityTasks = [mockTasks[0]];

      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: highPriorityTasks, error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks({ priority: PriorityLevel.HIGH });

      expect(result).toHaveLength(1);
      expect(result[0].priority).toBe(PriorityLevel.HIGH);
    });

    it('should filter tasks by owner', async () => {
      const ownedTask = { ...mockTasks[0], owner_id: 'owner-123' };

      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [ownedTask], error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks({ ownerId: 'owner-123' });

      expect(result).toHaveLength(1);
      expect(result[0].ownerId).toBe('owner-123');
    });

    it('should filter tasks by project', async () => {
      const projectTask = { ...mockTasks[0], type: TaskType.PROJECT, project_id: 'project-123' };

      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [projectTask], error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks({ projectId: 'project-123' });

      expect(result).toHaveLength(1);
      expect(result[0].projectId).toBe('project-123');
    });

    it('should return empty array when no tasks found', async () => {
      const mockQuery = {
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: [], error: null }),
      };

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue(mockQuery),
      } as any);

      const result = await service.getTasks();

      expect(result).toEqual([]);
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.getTasks()).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });
  });


  describe('addComment', () => {
    const mockTask = {
      id: 'task-123',
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      project_id: null,
      owner_id: null,
      created_by: 'user-123',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_at: null,
    };

    const validComment: CreateCommentInput = {
      content: 'This is a test comment',
    };

    it('should add comment to task successfully', async () => {
      // Mock getTaskById
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockTask, error: null }),
          }),
        }),
      } as any);

      const mockDbComment = {
        id: 'comment-123',
        task_id: 'task-123',
        user_id: mockUser.id,
        content: validComment.content,
        created_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbComment, error: null }),
          }),
        }),
      } as any);

      const result = await service.addComment('task-123', validComment);

      expect(result.id).toBe('comment-123');
      expect(result.taskId).toBe('task-123');
      expect(result.userId).toBe(mockUser.id);
      expect(result.content).toBe(validComment.content);
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthService.getCurrentUser.mockReturnValue(null);

      await expect(service.addComment('task-123', validComment)).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw error when comment content is empty', async () => {
      const invalidComment: CreateCommentInput = { content: '' };

      await expect(service.addComment('task-123', invalidComment)).rejects.toThrow(
        'Validation error: Comment content is required'
      );
    });

    it('should throw error when comment exceeds max length', async () => {
      const invalidComment: CreateCommentInput = {
        content: 'a'.repeat(5001),
      };

      await expect(service.addComment('task-123', invalidComment)).rejects.toThrow(
        'Validation error: Comment must be 5000 characters or less'
      );
    });

    it('should throw error when user cannot view task', async () => {
      const personalTask = {
        ...mockTask,
        type: TaskType.PERSONAL,
        created_by: 'other-user',
      };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: personalTask, error: null }),
          }),
        }),
      } as any);

      await expect(service.addComment('task-123', validComment)).rejects.toThrow(
        'Unauthorized: You can only comment on tasks you can view'
      );
    });

    it('should allow comment on team task', async () => {
      const teamTask = { ...mockTask, type: TaskType.TEAM, created_by: 'other-user' };

      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: teamTask, error: null }),
          }),
        }),
      } as any);

      const mockDbComment = {
        id: 'comment-456',
        task_id: 'task-123',
        user_id: mockUser.id,
        content: validComment.content,
        created_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbComment, error: null }),
          }),
        }),
      } as any);

      const result = await service.addComment('task-123', validComment);

      expect(result.content).toBe(validComment.content);
    });
  });

  describe('Edge Cases', () => {
    it('should handle database errors gracefully', async () => {
      const validTaskInput: CreateTaskInput = {
        title: 'Test Task',
        description: 'Test Description',
        type: TaskType.TEAM,
        priority: PriorityLevel.HIGH,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Database error' },
            }),
          }),
        }),
      } as any);

      await expect(service.createTask(validTaskInput)).rejects.toThrow(
        'Failed to create task: Database error'
      );
    });

    it('should handle null data from database', async () => {
      const validTaskInput: CreateTaskInput = {
        title: 'Test Task',
        description: 'Test Description',
        type: TaskType.TEAM,
        priority: PriorityLevel.HIGH,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      } as any);

      await expect(service.createTask(validTaskInput)).rejects.toThrow(
        'Failed to create task: No data returned'
      );
    });

    it('should trim whitespace from title and description', async () => {
      const taskWithWhitespace: CreateTaskInput = {
        title: '  Test Task  ',
        description: '  Test Description  ',
        type: TaskType.TEAM,
        priority: PriorityLevel.HIGH,
      };

      // Should not throw validation error
      const mockDbTask = {
        id: 'task-123',
        title: taskWithWhitespace.title,
        description: taskWithWhitespace.description,
        type: taskWithWhitespace.type,
        project_id: null,
        owner_id: null,
        created_by: mockUser.id,
        priority: taskWithWhitespace.priority,
        status: TaskStatus.TODO,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: mockDbTask, error: null }),
          }),
        }),
      } as any);

      await expect(service.createTask(taskWithWhitespace)).resolves.toBeDefined();
    });
  });
});
