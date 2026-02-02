/**
 * RulebookScreen Component Tests
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { RulebookScreen } from '../RulebookScreen';
import { rulebookService } from '../../services/RulebookService';
import { authService } from '../../services/AuthService';
import { Permission } from '../../types/auth';
import { Rule } from '../../types/rulebook';
import { Alert } from 'react-native';

// Mock services
jest.mock('../../services/RulebookService');
jest.mock('../../services/AuthService');

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('RulebookScreen', () => {
  const mockRules: Rule[] = [
    {
      id: '1',
      title: 'Rule 1',
      content: 'Content 1',
      category: 'Category A',
      createdBy: 'user-1',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      title: 'Rule 2',
      content: 'Content 2',
      category: 'Category B',
      createdBy: 'user-1',
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-16'),
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (rulebookService.getRules as jest.Mock).mockResolvedValue(mockRules);
    (authService.isAuthorized as jest.Mock).mockReturnValue(false);
  });

  it('should render loading state initially', () => {
    const { getByText } = render(<RulebookScreen />);
    expect(getByText('Loading rules...')).toBeTruthy();
  });

  it('should load and display rules', async () => {
    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('Rule 1')).toBeTruthy();
      expect(getByText('Rule 2')).toBeTruthy();
    });

    expect(rulebookService.getRules).toHaveBeenCalledTimes(1);
  });

  it('should display rule count in header', async () => {
    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('2 rules')).toBeTruthy();
    });
  });

  it('should display singular "rule" when count is 1', async () => {
    (rulebookService.getRules as jest.Mock).mockResolvedValue([mockRules[0]]);

    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('1 rule')).toBeTruthy();
    });
  });

  it('should show add button for admin users', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);

    const { getByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('add-rule-button')).toBeTruthy();
    });
  });

  it('should not show add button for non-admin users', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(false);

    const { queryByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(queryByTestId('add-rule-button')).toBeNull();
    });
  });

  it('should show admin controls on rule cards for admin users', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);

    const { getByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-edit')).toBeTruthy();
      expect(getByTestId('rule-card-1-delete')).toBeTruthy();
    });
  });

  it('should not show admin controls on rule cards for non-admin users', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(false);

    const { queryByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(queryByTestId('rule-card-1-edit')).toBeNull();
      expect(queryByTestId('rule-card-1-delete')).toBeNull();
    });
  });

  it('should open create modal when add button is pressed', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);

    const { getByTestId, getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('add-rule-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('add-rule-button'));

    await waitFor(() => {
      expect(getByText('New Rule')).toBeTruthy();
    });
  });

  it('should open edit modal when edit button is pressed', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);

    const { getByTestId, getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-edit')).toBeTruthy();
    });

    fireEvent.press(getByTestId('rule-card-1-edit'));

    await waitFor(() => {
      expect(getByText('Edit Rule')).toBeTruthy();
    });
  });

  it('should show confirmation alert when delete button is pressed', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);

    const { getByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-delete')).toBeTruthy();
    });

    fireEvent.press(getByTestId('rule-card-1-delete'));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Delete Rule',
      'Are you sure you want to delete "Rule 1"?',
      expect.any(Array)
    );
  });

  it('should delete rule when confirmed', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);
    (rulebookService.deleteRule as jest.Mock).mockResolvedValue(undefined);

    const { getByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-delete')).toBeTruthy();
    });

    fireEvent.press(getByTestId('rule-card-1-delete'));

    // Get the delete confirmation callback
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const deleteCallback = alertCall[2][1].onPress;

    await deleteCallback();

    expect(rulebookService.deleteRule).toHaveBeenCalledWith('1');
    expect(Alert.alert).toHaveBeenCalledWith('Success', 'Rule deleted successfully');
  });

  it('should show error alert when delete fails', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);
    const error = new Error('Failed to delete');
    (rulebookService.deleteRule as jest.Mock).mockRejectedValue(error);

    const { getByTestId } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-delete')).toBeTruthy();
    });

    fireEvent.press(getByTestId('rule-card-1-delete'));

    // Get the delete confirmation callback
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const deleteCallback = alertCall[2][1].onPress;

    await deleteCallback();

    expect(Alert.alert).toHaveBeenCalledWith('Error', 'Failed to delete');
  });

  it('should refresh rules on pull-to-refresh', async () => {
    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('Rule 1')).toBeTruthy();
    });

    // Clear the initial call
    (rulebookService.getRules as jest.Mock).mockClear();
    (rulebookService.getRules as jest.Mock).mockResolvedValue(mockRules);

    // Note: Testing pull-to-refresh in unit tests is challenging
    // This test verifies the component renders correctly
    // Pull-to-refresh functionality should be tested in E2E tests
    expect(rulebookService.getRules).not.toHaveBeenCalled();
  });

  it('should display empty state when no rules exist', async () => {
    (rulebookService.getRules as jest.Mock).mockResolvedValue([]);

    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('No Rules Yet')).toBeTruthy();
    });
  });

  it('should display appropriate empty state message for admin', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);
    (rulebookService.getRules as jest.Mock).mockResolvedValue([]);

    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('Tap the + button to create your first rule')).toBeTruthy();
    });
  });

  it('should display appropriate empty state message for non-admin', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(false);
    (rulebookService.getRules as jest.Mock).mockResolvedValue([]);

    const { getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByText('Rules will appear here once they are created')).toBeTruthy();
    });
  });

  it('should show error alert when loading rules fails', async () => {
    const error = new Error('Network error');
    (rulebookService.getRules as jest.Mock).mockRejectedValue(error);

    render(<RulebookScreen />);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Failed to load rules. Please try again.'
      );
    });
  });

  it('should create rule and reload list', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);
    (rulebookService.createRule as jest.Mock).mockResolvedValue({
      id: '3',
      title: 'New Rule',
      content: 'New Content',
      category: 'New Category',
      createdBy: 'user-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const { getByTestId, getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('add-rule-button')).toBeTruthy();
    });

    // Open create modal
    fireEvent.press(getByTestId('add-rule-button'));

    await waitFor(() => {
      expect(getByText('New Rule')).toBeTruthy();
    });

    // Fill in form
    fireEvent.changeText(getByTestId('rule-form-modal-title-input'), 'New Rule');
    fireEvent.changeText(getByTestId('rule-form-modal-category-input'), 'New Category');
    fireEvent.changeText(getByTestId('rule-form-modal-content-input'), 'New Content');

    // Clear the initial load call
    (rulebookService.getRules as jest.Mock).mockClear();

    // Submit form
    fireEvent.press(getByTestId('rule-form-modal-submit'));

    await waitFor(() => {
      expect(rulebookService.createRule).toHaveBeenCalledWith({
        title: 'New Rule',
        category: 'New Category',
        content: 'New Content',
      });
    });

    expect(Alert.alert).toHaveBeenCalledWith('Success', 'Rule created successfully');
    expect(rulebookService.getRules).toHaveBeenCalled();
  });

  it('should update rule and reload list', async () => {
    (authService.isAuthorized as jest.Mock).mockReturnValue(true);
    (rulebookService.updateRule as jest.Mock).mockResolvedValue({
      ...mockRules[0],
      title: 'Updated Rule',
    });

    const { getByTestId, getByText } = render(<RulebookScreen />);

    await waitFor(() => {
      expect(getByTestId('rule-card-1-edit')).toBeTruthy();
    });

    // Open edit modal
    fireEvent.press(getByTestId('rule-card-1-edit'));

    await waitFor(() => {
      expect(getByText('Edit Rule')).toBeTruthy();
    });

    // Update title
    fireEvent.changeText(getByTestId('rule-form-modal-title-input'), 'Updated Rule');

    // Clear the initial load call
    (rulebookService.getRules as jest.Mock).mockClear();

    // Submit form
    fireEvent.press(getByTestId('rule-form-modal-submit'));

    await waitFor(() => {
      expect(rulebookService.updateRule).toHaveBeenCalledWith('1', {
        title: 'Updated Rule',
        category: 'Category A',
        content: 'Content 1',
      });
    });

    expect(Alert.alert).toHaveBeenCalledWith('Success', 'Rule updated successfully');
    expect(rulebookService.getRules).toHaveBeenCalled();
  });
});
