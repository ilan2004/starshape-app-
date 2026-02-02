/**
 * Unit tests for GradientButton component
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { GradientButton } from '../GradientButton';

describe('GradientButton', () => {
  it('should render with title', () => {
    const { getByText } = render(
      <GradientButton title="Test Button" onPress={() => {}} />
    );
    
    expect(getByText('Test Button')).toBeTruthy();
  });

  it('should call onPress when pressed', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <GradientButton title="Test Button" onPress={onPressMock} />
    );
    
    fireEvent.press(getByText('Test Button'));
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });

  it('should not call onPress when disabled', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <GradientButton title="Test Button" onPress={onPressMock} disabled />
    );
    
    fireEvent.press(getByText('Test Button'));
    expect(onPressMock).not.toHaveBeenCalled();
  });

  it('should show loading indicator when loading', () => {
    const { queryByText, UNSAFE_getByType } = render(
      <GradientButton title="Test Button" onPress={() => {}} loading />
    );
    
    // Title should not be visible
    expect(queryByText('Test Button')).toBeNull();
    
    // ActivityIndicator should be present
    const activityIndicator = UNSAFE_getByType('ActivityIndicator' as any);
    expect(activityIndicator).toBeTruthy();
  });

  it('should not call onPress when loading', () => {
    const onPressMock = jest.fn();
    const { getByTestId } = render(
      <GradientButton
        title="Test Button"
        onPress={onPressMock}
        loading
        testID="test-button"
      />
    );
    
    fireEvent.press(getByTestId('test-button'));
    expect(onPressMock).not.toHaveBeenCalled();
  });

  it('should apply custom styles', () => {
    const customStyle = { marginTop: 20 };
    const { getByTestId } = render(
      <GradientButton
        title="Test Button"
        onPress={() => {}}
        style={customStyle}
        testID="test-button"
      />
    );
    
    const button = getByTestId('test-button');
    // Style can be an array or object, check if it includes the custom style
    const styles = Array.isArray(button.props.style) ? button.props.style : [button.props.style];
    expect(styles).toContainEqual(expect.objectContaining(customStyle));
  });
});
