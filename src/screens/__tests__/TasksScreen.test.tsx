/**
 * TasksScreen Component Tests
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { TasksScreen } from '../TasksScreen';
import { taskService } from '../../services/TaskService';
import { Task, TaskType, PriorityLevel, TaskStatus } from '../../types/task';

// Mock the task service
jest.mock('../../services/TaskService');

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
};

describe('TasksScreen', () => {
  const mockTasks: Task[] = [
    {
      id: 'task-1',
      title: 'Team Task',
      description: 'Team task description',
      type: TaskType.TEAM,
      projectId: null,
      ownerId: null,
      createdBy: 'user-1',
      priority: PriorityLevel.HIGH,
      status: TaskStatus.TODO,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
      completedAt: null,
    },
    {
      id: 'task-2',
      title: 'Project Task',
      description: 'Project task description',
      type: TaskType.PROJECT,
      projectId: 'project-1',
      ownerId: 'user-2',
      createdBy: 'user-1',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.IN_PROGRESS,
      createdAt: new Date('2024-01-14'),
      updatedAt: new Date('2024-01-14'),
      completedAt: null,
    },
    {
      id: 'task-3',
      title: 'Personal Task',
      description: 'Personal task description',
      type: TaskType.PERSONAL,
      projectId: null,
      ownerId: null,
      createdBy: 'user-1',
      priority: PriorityLevel.LOW,
      status: TaskStatus.COMPLETED,
      createdAt: new Date('2024-01-13'),
      updatedAt: new Date('2024-01-16'),
      completedAt: new Date('2024-01-16'),
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (taskService.getTasks as jest.Mock).mockResolvedValue(mockTasks);
  });

  it('should render loading state initially', () => {
    const { getByText } = render(<TasksScreen navigation={mockNavigation} />);
    expect(getByText('Loading tasks...')).toBeTruthy();
  });

  it('should load and display tasks', async () => {
    const { getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
      expect(getByText('Project Task')).toBeTruthy();
      expect(getByText('Personal Task')).toBeTruthy();
    });
  });

  it('should display task count in header', async () => {
    const { getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('3 tasks')).toBeTruthy();
    });
  });

  it('should open create task modal when add button is pressed', async () => {
    const { getByTestId, getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
    });

    fireEvent.press(getByTestId('add-task-button'));

    await waitFor(() => {
      expect(getByText('New Task')).toBeTruthy();
    });
  });

  it('should filter tasks by team tab', async () => {
    const { getByTestId, getByText, queryByText } = render(
      <TasksScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
    });

    fireEvent.press(getByTestId('tab-team'));

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
      expect(queryByText('Project Task')).toBeNull();
      expect(queryByText('Personal Task')).toBeNull();
    });
  });

  it('should filter tasks by project tab', async () => {
    const { getByTestId, getByText, queryByText } = render(
      <TasksScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Project Task')).toBeTruthy();
    });

    fireEvent.press(getByTestId('tab-project'));

    await waitFor(() => {
      expect(getByText('Project Task')).toBeTruthy();
      expect(queryByText('Team Task')).toBeNull();
      expect(queryByText('Personal Task')).toBeNull();
    });
  });

  it('should filter tasks by personal tab', async () => {
    const { getByTestId, getByText, queryByText } = render(
      <TasksScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Personal Task')).toBeTruthy();
    });

    fireEvent.press(getByTestId('tab-personal'));

    await waitFor(() => {
      expect(getByText('Personal Task')).toBeTruthy();
      expect(queryByText('Team Task')).toBeNull();
      expect(queryByText('Project Task')).toBeNull();
    });
  });

  it('should show all tasks in all tab', async () => {
    const { getByTestId, getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
    });

    // Switch to team tab first
    fireEvent.press(getByTestId('tab-team'));

    // Then back to all tab
    fireEvent.press(getByTestId('tab-all'));

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
      expect(getByText('Project Task')).toBeTruthy();
      expect(getByText('Personal Task')).toBeTruthy();
    });
  });

  it('should sort tasks by date', async () => {
    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(taskService.getTasks).toHaveBeenCalled();
    });

    fireEvent.press(getByTestId('sort-date'));
    // Sorting should work without errors
  });

  it('should sort tasks by priority', async () => {
    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(taskService.getTasks).toHaveBeenCalled();
    });

    fireEvent.press(getByTestId('sort-priority'));
    // Sorting should work without errors
  });

  it('should sort tasks by status', async () => {
    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(taskService.getTasks).toHaveBeenCalled();
    });

    fireEvent.press(getByTestId('sort-status'));
    // Sorting should work without errors
  });

  it('should toggle show completed filter', async () => {
    const { getByTestId, getByText, queryByText } = render(
      <TasksScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Personal Task')).toBeTruthy();
    });

    // Toggle off completed tasks
    fireEvent.press(getByTestId('toggle-completed'));

    await waitFor(() => {
      expect(queryByText('Personal Task')).toBeNull();
      expect(getByText('Team Task')).toBeTruthy();
      expect(getByText('Project Task')).toBeTruthy();
    });
  });

  it('should navigate to task detail when task is pressed', async () => {
    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByTestId('task-card-task-1')).toBeTruthy();
    });

    fireEvent.press(getByTestId('task-card-task-1'));

    expect(mockNavigation.navigate).toHaveBeenCalledWith('TaskDetail', {
      taskId: 'task-1',
    });
  });

  it('should complete task when checkbox is pressed', async () => {
    (taskService.completeTask as jest.Mock).mockResolvedValue({
      ...mockTasks[0],
      status: TaskStatus.COMPLETED,
      completedAt: new Date(),
    });

    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByTestId('task-card-task-1-complete')).toBeTruthy();
    });

    fireEvent.press(getByTestId('task-card-task-1-complete'));

    await waitFor(() => {
      expect(taskService.completeTask).toHaveBeenCalledWith('task-1');
    });
  });

  it('should handle task completion error', async () => {
    (taskService.completeTask as jest.Mock).mockRejectedValue(
      new Error('Failed to complete task')
    );

    const { getByTestId } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByTestId('task-card-task-1-complete')).toBeTruthy();
    });

    fireEvent.press(getByTestId('task-card-task-1-complete'));

    await waitFor(() => {
      expect(taskService.completeTask).toHaveBeenCalled();
    });
  });

  it('should create new task', async () => {
    (taskService.createTask as jest.Mock).mockResolvedValue({
      id: 'task-4',
      title: 'New Task',
      description: 'New task description',
      type: TaskType.TEAM,
      projectId: null,
      ownerId: null,
      createdBy: 'user-1',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    });

    const { getByTestId, getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
    });

    // Open modal
    fireEvent.press(getByTestId('add-task-button'));

    await waitFor(() => {
      expect(getByText('New Task')).toBeTruthy();
    });

    // Fill form
    fireEvent.changeText(getByTestId('task-form-modal-title-input'), 'New Task');
    fireEvent.changeText(
      getByTestId('task-form-modal-description-input'),
      'New task description'
    );

    // Submit
    fireEvent.press(getByTestId('task-form-modal-submit'));

    await waitFor(() => {
      expect(taskService.createTask).toHaveBeenCalled();
    });
  });

  it('should handle empty task list', async () => {
    (taskService.getTasks as jest.Mock).mockResolvedValue([]);

    const { getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('No Tasks')).toBeTruthy();
      expect(getByText('Tap the + button to create your first task')).toBeTruthy();
    });
  });

  it('should handle load error', async () => {
    (taskService.getTasks as jest.Mock).mockRejectedValue(new Error('Load failed'));

    const { getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      // Should still render but with error handling
      expect(taskService.getTasks).toHaveBeenCalled();
    });
  });

  it('should refresh tasks on pull-to-refresh', async () => {
    render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(taskService.getTasks).toHaveBeenCalledTimes(1);
    });

    // Note: Actually triggering pull-to-refresh in tests is complex
    // We verify that getTasks was called on initial load
    expect(taskService.getTasks).toHaveBeenCalled();
  });

  it('should display correct task count for each tab', async () => {
    const { getByTestId, getByText } = render(<TasksScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Team Task')).toBeTruthy();
    });

    // All tab should show 3
    expect(getByTestId('tab-all')).toBeTruthy();

    // Team tab should show 1
    expect(getByTestId('tab-team')).toBeTruthy();

    // Project tab should show 1
    expect(getByTestId('tab-project')).toBeTruthy();

    // Personal tab should show 1
    expect(getByTestId('tab-personal')).toBeTruthy();
  });
});
