/**
 * Unit tests for Input component
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Input } from '../Input';

describe('Input', () => {
  it('should render with label', () => {
    const { getByText } = render(
      <Input label="Email" value="" onChangeText={() => {}} />
    );
    
    expect(getByText('Email')).toBeTruthy();
  });

  it('should call onChangeText when text changes', () => {
    const onChangeTextMock = jest.fn();
    const { getByTestId } = render(
      <Input
        label="Email"
        value=""
        onChangeText={onChangeTextMock}
        testID="email-input"
      />
    );
    
    const input = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(input, 'test@example.com');
    
    expect(onChangeTextMock).toHaveBeenCalledWith('test@example.com');
  });

  it('should display error message when error prop is provided', () => {
    const { getByText } = render(
      <Input
        label="Email"
        value=""
        onChangeText={() => {}}
        error="Email is required"
      />
    );
    
    expect(getByText('Email is required')).toBeTruthy();
  });

  it('should not display error message when error prop is not provided', () => {
    const { queryByText } = render(
      <Input label="Email" value="" onChangeText={() => {}} />
    );
    
    expect(queryByText('Email is required')).toBeNull();
  });

  it('should handle focus and blur events', () => {
    const onFocusMock = jest.fn();
    const onBlurMock = jest.fn();
    const { getByTestId } = render(
      <Input
        label="Email"
        value=""
        onChangeText={() => {}}
        onFocus={onFocusMock}
        onBlur={onBlurMock}
        testID="email-input"
      />
    );
    
    const input = getByTestId('email-input').findByType('TextInput' as any);
    
    fireEvent(input, 'focus');
    expect(onFocusMock).toHaveBeenCalled();
    
    fireEvent(input, 'blur');
    expect(onBlurMock).toHaveBeenCalled();
  });

  it('should pass through TextInput props', () => {
    const { getByTestId } = render(
      <Input
        label="Password"
        value=""
        onChangeText={() => {}}
        secureTextEntry
        autoCapitalize="none"
        testID="password-input"
      />
    );
    
    const input = getByTestId('password-input').findByType('TextInput' as any);
    expect(input.props.secureTextEntry).toBe(true);
    expect(input.props.autoCapitalize).toBe('none');
  });
});
