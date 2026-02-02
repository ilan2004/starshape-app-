/**
 * RuleFormModal Component Tests
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { RuleFormModal } from '../RuleFormModal';
import { Rule } from '../../types/rulebook';
import { Alert } from 'react-native';

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('RuleFormModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render create mode when no rule is provided', () => {
    const { getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    expect(getByText('New Rule')).toBeTruthy();
    expect(getByText('Create Rule')).toBeTruthy();
  });

  it('should render edit mode when rule is provided', () => {
    const mockRule: Rule = {
      id: '1',
      title: 'Test Rule',
      content: 'Test content',
      category: 'Testing',
      createdBy: 'user-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const { getByText, getByDisplayValue } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        rule={mockRule}
        testID="rule-form"
      />
    );

    expect(getByText('Edit Rule')).toBeTruthy();
    expect(getByText('Save Changes')).toBeTruthy();
    expect(getByDisplayValue('Test Rule')).toBeTruthy();
    expect(getByDisplayValue('Test content')).toBeTruthy();
    expect(getByDisplayValue('Testing')).toBeTruthy();
  });

  it('should call onClose when close button is pressed', () => {
    const { getByTestId } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    fireEvent.press(getByTestId('rule-form-close'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when cancel button is pressed', () => {
    const { getByTestId } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    fireEvent.press(getByTestId('rule-form-cancel'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should show validation error when title is empty', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Title is required')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should show validation error when content is empty', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const titleInput = getByTestId('rule-form-title-input');
    fireEvent.changeText(titleInput, 'Test Title');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Content is required')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should show validation error when category is empty', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const titleInput = getByTestId('rule-form-title-input');
    const contentInput = getByTestId('rule-form-content-input');
    
    fireEvent.changeText(titleInput, 'Test Title');
    fireEvent.changeText(contentInput, 'Test Content');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Category is required')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should call onSubmit with form data when all fields are valid', async () => {
    mockOnSubmit.mockResolvedValue(undefined);

    const { getByTestId } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const titleInput = getByTestId('rule-form-title-input');
    const categoryInput = getByTestId('rule-form-category-input');
    const contentInput = getByTestId('rule-form-content-input');
    
    fireEvent.changeText(titleInput, 'Test Title');
    fireEvent.changeText(categoryInput, 'Test Category');
    fireEvent.changeText(contentInput, 'Test Content');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        title: 'Test Title',
        category: 'Test Category',
        content: 'Test Content',
      });
    });

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('should show error alert when submission fails', async () => {
    const error = new Error('Failed to save rule');
    mockOnSubmit.mockRejectedValue(error);

    const { getByTestId } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const titleInput = getByTestId('rule-form-title-input');
    const categoryInput = getByTestId('rule-form-category-input');
    const contentInput = getByTestId('rule-form-content-input');
    
    fireEvent.changeText(titleInput, 'Test Title');
    fireEvent.changeText(categoryInput, 'Test Category');
    fireEvent.changeText(contentInput, 'Test Content');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Failed to save rule');
    });

    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('should show character count for content', () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    expect(getByText('0 / 10000 characters')).toBeTruthy();

    const contentInput = getByTestId('rule-form-content-input');
    fireEvent.changeText(contentInput, 'Test content');

    expect(getByText('12 / 10000 characters')).toBeTruthy();
  });

  it('should validate title length', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const titleInput = getByTestId('rule-form-title-input');
    const longTitle = 'a'.repeat(201);
    
    fireEvent.changeText(titleInput, longTitle);
    fireEvent.changeText(getByTestId('rule-form-category-input'), 'Test');
    fireEvent.changeText(getByTestId('rule-form-content-input'), 'Test');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Title must be 200 characters or less')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should validate content length', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const contentInput = getByTestId('rule-form-content-input');
    const longContent = 'a'.repeat(10001);
    
    fireEvent.changeText(getByTestId('rule-form-title-input'), 'Test');
    fireEvent.changeText(getByTestId('rule-form-category-input'), 'Test');
    fireEvent.changeText(contentInput, longContent);

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Content must be 10000 characters or less')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should validate category length', async () => {
    const { getByTestId, getByText } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    const categoryInput = getByTestId('rule-form-category-input');
    const longCategory = 'a'.repeat(101);
    
    fireEvent.changeText(getByTestId('rule-form-title-input'), 'Test');
    fireEvent.changeText(categoryInput, longCategory);
    fireEvent.changeText(getByTestId('rule-form-content-input'), 'Test');

    fireEvent.press(getByTestId('rule-form-submit'));

    await waitFor(() => {
      expect(getByText('Category must be 100 characters or less')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should reset form when modal is closed and reopened', () => {
    const { getByTestId, rerender, queryByDisplayValue } = render(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    // Fill in form
    fireEvent.changeText(getByTestId('rule-form-title-input'), 'Test Title');
    fireEvent.changeText(getByTestId('rule-form-category-input'), 'Test Category');
    fireEvent.changeText(getByTestId('rule-form-content-input'), 'Test Content');

    // Close modal
    rerender(
      <RuleFormModal
        visible={false}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    // Reopen modal
    rerender(
      <RuleFormModal
        visible={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        testID="rule-form"
      />
    );

    // Form should be reset
    expect(queryByDisplayValue('Test Title')).toBeNull();
    expect(queryByDisplayValue('Test Category')).toBeNull();
    expect(queryByDisplayValue('Test Content')).toBeNull();
  });
});
