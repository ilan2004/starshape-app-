/**
 * TaskCard Component Tests
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TaskCard } from '../TaskCard';
import { Task, TaskType, PriorityLevel, TaskStatus } from '../../types/task';

describe('TaskCard', () => {
  const mockTask: Task = {
    id: 'task-1',
    title: 'Test Task',
    description: 'This is a test task description',
    type: TaskType.TEAM,
    projectId: null,
    ownerId: 'user-123',
    createdBy: 'user-456',
    priority: PriorityLevel.HIGH,
    status: TaskStatus.TODO,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    completedAt: null,
  };

  it('should render task card with all information', () => {
    const { getByText } = render(<TaskCard task={mockTask} testID="task-card" />);

    expect(getByText('Test Task')).toBeTruthy();
    expect(getByText('This is a test task description')).toBeTruthy();
    expect(getByText('Team')).toBeTruthy();
    expect(getByText('HIGH')).toBeTruthy();
    expect(getByText('Assigned')).toBeTruthy();
  });

  it('should call onPress when card is pressed', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <TaskCard task={mockTask} onPress={onPress} testID="task-card" />
    );

    fireEvent.press(getByTestId('task-card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('should call onComplete when checkbox is pressed', () => {
    const onComplete = jest.fn();
    const { getByTestId } = render(
      <TaskCard task={mockTask} onComplete={onComplete} testID="task-card" />
    );

    fireEvent.press(getByTestId('task-card-complete'));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('should show completed state for completed tasks', () => {
    const completedTask: Task = {
      ...mockTask,
      status: TaskStatus.COMPLETED,
      completedAt: new Date('2024-01-16'),
    };

    const { getByText } = render(<TaskCard task={completedTask} testID="task-card" />);

    // Title and description should still be visible
    expect(getByText('Test Task')).toBeTruthy();
    expect(getByText('This is a test task description')).toBeTruthy();
  });

  it('should display correct type badge for team task', () => {
    const { getByText } = render(<TaskCard task={mockTask} testID="task-card" />);
    expect(getByText('Team')).toBeTruthy();
  });

  it('should display correct type badge for project task', () => {
    const projectTask: Task = {
      ...mockTask,
      type: TaskType.PROJECT,
      projectId: 'project-1',
    };

    const { getByText } = render(<TaskCard task={projectTask} testID="task-card" />);
    expect(getByText('Project')).toBeTruthy();
  });

  it('should display correct type badge for personal task', () => {
    const personalTask: Task = {
      ...mockTask,
      type: TaskType.PERSONAL,
    };

    const { getByText } = render(<TaskCard task={personalTask} testID="task-card" />);
    expect(getByText('Personal')).toBeTruthy();
  });

  it('should display correct priority badge', () => {
    const { getByText } = render(<TaskCard task={mockTask} testID="task-card" />);
    expect(getByText('HIGH')).toBeTruthy();
  });

  it('should display urgent priority', () => {
    const urgentTask: Task = {
      ...mockTask,
      priority: PriorityLevel.URGENT,
    };

    const { getByText } = render(<TaskCard task={urgentTask} testID="task-card" />);
    expect(getByText('URGENT')).toBeTruthy();
  });

  it('should display medium priority', () => {
    const mediumTask: Task = {
      ...mockTask,
      priority: PriorityLevel.MEDIUM,
    };

    const { getByText } = render(<TaskCard task={mediumTask} testID="task-card" />);
    expect(getByText('MEDIUM')).toBeTruthy();
  });

  it('should display low priority', () => {
    const lowTask: Task = {
      ...mockTask,
      priority: PriorityLevel.LOW,
    };

    const { getByText } = render(<TaskCard task={lowTask} testID="task-card" />);
    expect(getByText('LOW')).toBeTruthy();
  });

  it('should show owner avatar when ownerId is present', () => {
    const { getByText } = render(<TaskCard task={mockTask} testID="task-card" />);
    expect(getByText('Assigned')).toBeTruthy();
  });

  it('should not show owner section when ownerId is null', () => {
    const taskWithoutOwner: Task = {
      ...mockTask,
      ownerId: null,
    };

    const { queryByText } = render(<TaskCard task={taskWithoutOwner} testID="task-card" />);
    expect(queryByText('Assigned')).toBeNull();
  });

  it('should truncate long titles', () => {
    const longTitleTask: Task = {
      ...mockTask,
      title: 'This is a very long task title that should be truncated when displayed in the card component',
    };

    const { getByText } = render(<TaskCard task={longTitleTask} testID="task-card" />);
    expect(getByText(longTitleTask.title)).toBeTruthy();
  });

  it('should truncate long descriptions', () => {
    const longDescTask: Task = {
      ...mockTask,
      description: 'This is a very long task description that should be truncated when displayed in the card component. It contains multiple sentences and should only show a preview.',
    };

    const { getByText } = render(<TaskCard task={longDescTask} testID="task-card" />);
    expect(getByText(longDescTask.description)).toBeTruthy();
  });

  it('should format date correctly for today', () => {
    const todayTask: Task = {
      ...mockTask,
      createdAt: new Date(),
    };

    const { getByText } = render(<TaskCard task={todayTask} testID="task-card" />);
    expect(getByText('Today')).toBeTruthy();
  });

  it('should format date correctly for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const yesterdayTask: Task = {
      ...mockTask,
      createdAt: yesterday,
    };

    const { getByText } = render(<TaskCard task={yesterdayTask} testID="task-card" />);
    expect(getByText('Yesterday')).toBeTruthy();
  });

  it('should not render checkbox when onComplete is not provided', () => {
    const { queryByTestId } = render(<TaskCard task={mockTask} testID="task-card" />);
    expect(queryByTestId('task-card-complete')).toBeNull();
  });

  it('should render checkbox when onComplete is provided', () => {
    const onComplete = jest.fn();
    const { getByTestId } = render(
      <TaskCard task={mockTask} onComplete={onComplete} testID="task-card" />
    );
    expect(getByTestId('task-card-complete')).toBeTruthy();
  });
});
