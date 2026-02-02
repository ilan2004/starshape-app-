/**
 * RuleCard Component Tests
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { RuleCard } from '../RuleCard';
import { Rule } from '../../types/rulebook';

describe('RuleCard', () => {
  const mockRule: Rule = {
    id: '1',
    title: 'Test Rule',
    content: 'This is a test rule content that should be displayed in the card.',
    category: 'Testing',
    createdBy: 'user-1',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  it('should render rule information correctly', () => {
    const { getByText } = render(<RuleCard rule={mockRule} />);

    expect(getByText('Test Rule')).toBeTruthy();
    expect(getByText('This is a test rule content that should be displayed in the card.')).toBeTruthy();
    expect(getByText('Testing')).toBeTruthy();
  });

  it('should call onPress when card is pressed', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <RuleCard rule={mockRule} onPress={onPress} testID="rule-card" />
    );

    fireEvent.press(getByTestId('rule-card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('should show admin controls when showAdminControls is true', () => {
    const { getByText } = render(
      <RuleCard rule={mockRule} showAdminControls={true} testID="rule-card" />
    );

    expect(getByText('Edit')).toBeTruthy();
    expect(getByText('Delete')).toBeTruthy();
  });

  it('should not show admin controls when showAdminControls is false', () => {
    const { queryByText } = render(
      <RuleCard rule={mockRule} showAdminControls={false} />
    );

    expect(queryByText('Edit')).toBeNull();
    expect(queryByText('Delete')).toBeNull();
  });

  it('should call onEdit when edit button is pressed', () => {
    const onEdit = jest.fn();
    const { getByTestId } = render(
      <RuleCard
        rule={mockRule}
        showAdminControls={true}
        onEdit={onEdit}
        testID="rule-card"
      />
    );

    fireEvent.press(getByTestId('rule-card-edit'));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('should call onDelete when delete button is pressed', () => {
    const onDelete = jest.fn();
    const { getByTestId } = render(
      <RuleCard
        rule={mockRule}
        showAdminControls={true}
        onDelete={onDelete}
        testID="rule-card"
      />
    );

    fireEvent.press(getByTestId('rule-card-delete'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('should format date as "today" for current date', () => {
    const todayRule: Rule = {
      ...mockRule,
      updatedAt: new Date(),
    };

    const { getByText } = render(<RuleCard rule={todayRule} />);
    expect(getByText(/today/i)).toBeTruthy();
  });

  it('should format date as "yesterday" for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const yesterdayRule: Rule = {
      ...mockRule,
      updatedAt: yesterday,
    };

    const { getByText } = render(<RuleCard rule={yesterdayRule} />);
    expect(getByText(/yesterday/i)).toBeTruthy();
  });

  it('should format date as "X days ago" for recent dates', () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    
    const recentRule: Rule = {
      ...mockRule,
      updatedAt: threeDaysAgo,
    };

    const { getByText } = render(<RuleCard rule={recentRule} />);
    expect(getByText(/3 days ago/i)).toBeTruthy();
  });

  it('should truncate long titles to 2 lines', () => {
    const longTitleRule: Rule = {
      ...mockRule,
      title: 'This is a very long title that should be truncated to two lines maximum to prevent overflow',
    };

    const { getByText } = render(<RuleCard rule={longTitleRule} />);
    const titleElement = getByText(longTitleRule.title);
    expect(titleElement.props.numberOfLines).toBe(2);
  });

  it('should truncate long content to 3 lines', () => {
    const longContentRule: Rule = {
      ...mockRule,
      content: 'This is a very long content that should be truncated to three lines maximum. '.repeat(10),
    };

    const { getByText } = render(<RuleCard rule={longContentRule} />);
    const contentElement = getByText(longContentRule.content);
    expect(contentElement.props.numberOfLines).toBe(3);
  });
});
