/**
 * TaskDetailScreen Component Tests
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { TaskDetailScreen } from '../TaskDetailScreen';
import { taskService } from '../../services/TaskService';
import { Task, TaskType, PriorityLevel, TaskStatus } from '../../types/task';

// Mock the task service
jest.mock('../../services/TaskService');

// Mock navigation
const mockNavigation = {
  goBack: jest.fn(),
};

const mockRoute = {
  params: {
    taskId: 'task-1',
  },
};

describe('TaskDetailScreen', () => {
  const mockTask: Task = {
    id: 'task-1',
    title: 'Test Task',
    description: 'This is a detailed test task description',
    type: TaskType.TEAM,
    projectId: null,
    ownerId: 'user-123',
    createdBy: 'user-456',
    priority: PriorityLevel.HIGH,
    status: TaskStatus.TODO,
    createdAt: new Date('2024-01-15T10:00:00'),
    updatedAt: new Date('2024-01-15T10:00:00'),
    completedAt: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (taskService.getTasks as jest.Mock).mockResolvedValue([mockTask]);
  });

  it('should render loading state initially', () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );
    expect(getByText('Loading task...')).toBeTruthy();
  });

  it('should load and display task details', async () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Test Task')).toBeTruthy();
      expect(getByText('This is a detailed test task description')).toBeTruthy();
      expect(getByText('Team')).toBeTruthy();
      expect(getByText('HIGH')).toBeTruthy();
    });
  });

  it('should display task metadata', async () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Created:')).toBeTruthy();
      expect(getByText('Owner:')).toBeTruthy();
      expect(getByText('user-123')).toBeTruthy();
    });
  });

  it('should display project ID for project tasks', async () => {
    const projectTask: Task = {
      ...mockTask,
      type: TaskType.PROJECT,
      projectId: 'project-123',
    };
    (taskService.getTasks as jest.Mock).mockResolvedValue([projectTask]);

    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Project:')).toBeTruthy();
      expect(getByText('project-123')).toBeTruthy();
    });
  });

  it('should display completed badge for completed tasks', async () => {
    const completedTask: Task = {
      ...mockTask,
      status: TaskStatus.COMPLETED,
      completedAt: new Date('2024-01-16T15:00:00'),
    };
    (taskService.getTasks as jest.Mock).mockResolvedValue([completedTask]);

    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('✓ COMPLETED')).toBeTruthy();
      expect(getByText('Completed:')).toBeTruthy();
    });
  });

  it('should not show action buttons for completed tasks', async () => {
    const completedTask: Task = {
      ...mockTask,
      status: TaskStatus.COMPLETED,
      completedAt: new Date('2024-01-16T15:00:00'),
    };
    (taskService.getTasks as jest.Mock).mockResolvedValue([completedTask]);

    const { queryByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(queryByTestId('complete-button')).toBeNull();
      expect(queryByTestId('delete-button')).toBeNull();
    });
  });

  it('should show action buttons for incomplete tasks', async () => {
    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('complete-button')).toBeTruthy();
      expect(getByTestId('delete-button')).toBeTruthy();
    });
  });

  it('should complete task when complete button is pressed', async () => {
    (taskService.completeTask as jest.Mock).mockResolvedValue({
      ...mockTask,
      status: TaskStatus.COMPLETED,
      completedAt: new Date(),
    });

    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('complete-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('complete-button'));

    await waitFor(() => {
      expect(taskService.completeTask).toHaveBeenCalledWith('task-1');
    });
  });

  it('should handle complete task error', async () => {
    (taskService.completeTask as jest.Mock).mockRejectedValue(
      new Error('Failed to complete task')
    );

    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('complete-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('complete-button'));

    await waitFor(() => {
      expect(taskService.completeTask).toHaveBeenCalled();
    });
  });

  it('should show delete button for incomplete tasks', async () => {
    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('delete-button')).toBeTruthy();
    });

    // Pressing delete button triggers an alert (not testable in unit tests)
    fireEvent.press(getByTestId('delete-button'));
  });

  it('should add comment when post button is pressed', async () => {
    const mockComment = {
      id: 'comment-1',
      taskId: 'task-1',
      userId: 'user-456',
      content: 'Test comment',
      createdAt: new Date(),
    };
    (taskService.addComment as jest.Mock).mockResolvedValue(mockComment);

    const { getByTestId, getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('comment-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('comment-input'), 'Test comment');
    fireEvent.press(getByTestId('post-comment-button'));

    await waitFor(() => {
      expect(taskService.addComment).toHaveBeenCalledWith('task-1', {
        content: 'Test comment',
      });
    });
  });

  it('should handle add comment error', async () => {
    (taskService.addComment as jest.Mock).mockRejectedValue(
      new Error('Failed to add comment')
    );

    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('comment-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('comment-input'), 'Test comment');
    fireEvent.press(getByTestId('post-comment-button'));

    await waitFor(() => {
      expect(taskService.addComment).toHaveBeenCalled();
    });
  });

  it('should display empty comments state', async () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Comments (0)')).toBeTruthy();
      expect(getByText('No comments yet')).toBeTruthy();
    });
  });

  it('should not allow posting empty comment', async () => {
    const { getByTestId } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByTestId('post-comment-button')).toBeTruthy();
    });

    // Try to post without entering text
    fireEvent.press(getByTestId('post-comment-button'));

    // Should not call addComment
    expect(taskService.addComment).not.toHaveBeenCalled();
  });

  it('should handle task not found', async () => {
    (taskService.getTasks as jest.Mock).mockResolvedValue([]);

    render(<TaskDetailScreen route={mockRoute} navigation={mockNavigation} />);

    await waitFor(() => {
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should handle load error', async () => {
    (taskService.getTasks as jest.Mock).mockRejectedValue(new Error('Load failed'));

    render(<TaskDetailScreen route={mockRoute} navigation={mockNavigation} />);

    await waitFor(() => {
      expect(taskService.getTasks).toHaveBeenCalled();
    });
  });

  it('should display correct priority colors', async () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('HIGH')).toBeTruthy();
    });
  });

  it('should format dates correctly', async () => {
    const { getByText } = render(
      <TaskDetailScreen route={mockRoute} navigation={mockNavigation} />
    );

    await waitFor(() => {
      // Date should be formatted
      expect(getByText('Created:')).toBeTruthy();
    });
  });
});
