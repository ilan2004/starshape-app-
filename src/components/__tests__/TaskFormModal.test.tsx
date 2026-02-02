/**
 * TaskFormModal Component Tests
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { TaskFormModal } from '../TaskFormModal';
import { Task, TaskType, PriorityLevel, TaskStatus } from '../../types/task';

describe('TaskFormModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render modal when visible', () => {
    const { getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    expect(getByText('New Task')).toBeTruthy();
  });

  it('should not render modal when not visible', () => {
    const { queryByText } = render(
      <TaskFormModal
        visible={false}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    expect(queryByText('New Task')).toBeNull();
  });

  it('should show "Edit Task" title when editing', () => {
    const mockTask: Task = {
      id: 'task-1',
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      projectId: null,
      ownerId: null,
      createdBy: 'user-1',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    };

    const { getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        task={mockTask}
        testID="task-form"
      />
    );

    expect(getByText('Edit Task')).toBeTruthy();
  });

  it('should call onClose when close button is pressed', () => {
    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    fireEvent.press(getByTestId('task-form-close'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when cancel button is pressed', () => {
    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    fireEvent.press(getByTestId('task-form-cancel'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should show validation error when title is empty', async () => {
    const { getByTestId, getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(getByText('Title is required')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should show validation error when description is empty', async () => {
    const { getByTestId, getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Fill in title only
    fireEvent.changeText(getByTestId('task-form-title-input'), 'Test Title');
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(getByText('Description is required')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should show validation error when project task has no project ID', async () => {
    const { getByTestId, getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Fill in required fields
    fireEvent.changeText(getByTestId('task-form-title-input'), 'Test Title');
    fireEvent.changeText(getByTestId('task-form-description-input'), 'Test Description');
    
    // Select project type
    fireEvent.press(getByTestId('task-form-type-project'));
    
    // Submit without project ID
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(getByText('Project ID is required for project tasks')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should submit valid task data', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Fill in form
    fireEvent.changeText(getByTestId('task-form-title-input'), 'Test Title');
    fireEvent.changeText(getByTestId('task-form-description-input'), 'Test Description');
    
    // Submit
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        title: 'Test Title',
        description: 'Test Description',
        type: TaskType.TEAM,
        priority: PriorityLevel.MEDIUM,
        projectId: undefined,
        ownerId: undefined,
      });
    });
  });

  it('should allow selecting task type', () => {
    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    fireEvent.press(getByTestId('task-form-type-personal'));
    // Type selection should work without errors
  });

  it('should allow selecting priority level', () => {
    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    fireEvent.press(getByTestId('task-form-priority-urgent'));
    // Priority selection should work without errors
  });

  it('should show project ID field when project type is selected', () => {
    const { getByTestId, queryByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Initially no project ID field
    expect(queryByTestId('task-form-project-input')).toBeNull();

    // Select project type
    fireEvent.press(getByTestId('task-form-type-project'));

    // Now project ID field should appear
    expect(getByTestId('task-form-project-input')).toBeTruthy();
  });

  it('should not show task type selector when editing', () => {
    const mockTask: Task = {
      id: 'task-1',
      title: 'Test Task',
      description: 'Test Description',
      type: TaskType.TEAM,
      projectId: null,
      ownerId: null,
      createdBy: 'user-1',
      priority: PriorityLevel.MEDIUM,
      status: TaskStatus.TODO,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    };

    const { queryByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        task={mockTask}
        testID="task-form"
      />
    );

    expect(queryByTestId('task-form-type-team')).toBeNull();
    expect(queryByTestId('task-form-type-project')).toBeNull();
    expect(queryByTestId('task-form-type-personal')).toBeNull();
  });

  it('should pre-fill form when editing task', () => {
    const mockTask: Task = {
      id: 'task-1',
      title: 'Existing Task',
      description: 'Existing Description',
      type: TaskType.TEAM,
      projectId: null,
      ownerId: 'user-123',
      createdBy: 'user-1',
      priority: PriorityLevel.HIGH,
      status: TaskStatus.TODO,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    };

    const { getByDisplayValue } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        task={mockTask}
        testID="task-form"
      />
    );

    expect(getByDisplayValue('Existing Task')).toBeTruthy();
    expect(getByDisplayValue('Existing Description')).toBeTruthy();
    expect(getByDisplayValue('user-123')).toBeTruthy();
  });

  it('should handle submission error', async () => {
    mockOnSubmit.mockRejectedValue(new Error('Submission failed'));

    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Fill in form
    fireEvent.changeText(getByTestId('task-form-title-input'), 'Test Title');
    fireEvent.changeText(getByTestId('task-form-description-input'), 'Test Description');
    
    // Submit
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalled();
    });

    // Modal should not close on error
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('should trim whitespace from inputs', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    const { getByTestId } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Fill in form with extra whitespace
    fireEvent.changeText(getByTestId('task-form-title-input'), '  Test Title  ');
    fireEvent.changeText(getByTestId('task-form-description-input'), '  Test Description  ');
    
    // Submit
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        title: 'Test Title',
        description: 'Test Description',
        type: TaskType.TEAM,
        priority: PriorityLevel.MEDIUM,
        projectId: undefined,
        ownerId: undefined,
      });
    });
  });

  it('should validate title length', async () => {
    const { getByTestId, getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Create a title that's too long (>200 characters)
    const longTitle = 'a'.repeat(201);
    fireEvent.changeText(getByTestId('task-form-title-input'), longTitle);
    fireEvent.changeText(getByTestId('task-form-description-input'), 'Test Description');
    
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(getByText('Title must be 200 characters or less')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should validate description length', async () => {
    const { getByTestId, getByText } = render(
      <TaskFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="task-form"
      />
    );

    // Create a description that's too long (>2000 characters)
    const longDesc = 'a'.repeat(2001);
    fireEvent.changeText(getByTestId('task-form-title-input'), 'Test Title');
    fireEvent.changeText(getByTestId('task-form-description-input'), longDesc);
    
    fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() => {
      expect(getByText('Description must be 2000 characters or less')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });
});
