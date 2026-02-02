/**
 * Unit tests for LoginScreen component
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { LoginScreen } from '../LoginScreen';
import { authService } from '../../services/AuthService';

// Mock the authService
jest.mock('../../services/AuthService', () => ({
  authService: {
    signIn: jest.fn(),
    signUp: jest.fn(),
  },
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render login form', () => {
    const { getByText, getByTestId } = render(<LoginScreen />);
    
    expect(getByText('Starshape')).toBeTruthy();
    expect(getByText('Team Manager')).toBeTruthy();
    expect(getByText('Welcome Back')).toBeTruthy();
    expect(getByTestId('email-input')).toBeTruthy();
    expect(getByTestId('password-input')).toBeTruthy();
    expect(getByTestId('submit-auth')).toBeTruthy();
  });

  it('should validate email field', async () => {
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Email is required')).toBeTruthy();
    });
  });

  it('should validate email format', async () => {
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'invalid-email');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Please enter a valid email address')).toBeTruthy();
    });
  });

  it('should validate password field', async () => {
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Password is required')).toBeTruthy();
    });
  });

  it('should validate password length', async () => {
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, '12345');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Password must be at least 6 characters')).toBeTruthy();
    });
  });

  it('should call authService.signIn with valid credentials', async () => {
    const mockSignIn = authService.signIn as jest.Mock;
    mockSignIn.mockResolvedValue({ id: '1', email: 'test@example.com' });
    
    const { getByTestId } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, 'password123');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });

  it('should call onLoginSuccess callback on successful login', async () => {
    const mockSignIn = authService.signIn as jest.Mock;
    mockSignIn.mockResolvedValue({ id: '1', email: 'test@example.com' });
    
    const onLoginSuccessMock = jest.fn();
    const { getByTestId } = render(<LoginScreen onLoginSuccess={onLoginSuccessMock} />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, 'password123');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(onLoginSuccessMock).toHaveBeenCalled();
    });
  });

  it('should display error message on authentication failure', async () => {
    const mockSignIn = authService.signIn as jest.Mock;
    mockSignIn.mockRejectedValue(new Error('Invalid login credentials'));
    
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, 'wrongpassword');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Invalid email or password. Please try again.')).toBeTruthy();
    });
  });

  it('should show loading state during authentication', async () => {
    const mockSignIn = authService.signIn as jest.Mock;
    mockSignIn.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    
    const { getByTestId, UNSAFE_queryByType } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, 'password123');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    // Should show loading indicator
    await waitFor(() => {
      const activityIndicator = UNSAFE_queryByType('ActivityIndicator' as any);
      expect(activityIndicator).toBeTruthy();
    });
  });

  it('should clear errors when user starts typing', async () => {
    const { getByTestId, getByText, queryByText } = render(<LoginScreen />);
    
    // Trigger validation error
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Email is required')).toBeTruthy();
    });
    
    // Start typing in email field
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 't');
    
    // Error should be cleared
    expect(queryByText('Email is required')).toBeNull();
  });

  it('should handle network errors', async () => {
    const mockSignIn = authService.signIn as jest.Mock;
    mockSignIn.mockRejectedValue(new Error('network error'));
    
    const { getByTestId, getByText } = render(<LoginScreen />);
    
    const emailInput = getByTestId('email-input').findByType('TextInput' as any);
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const passwordInput = getByTestId('password-input').findByType('TextInput' as any);
    fireEvent.changeText(passwordInput, 'password123');
    
    const submitButton = getByTestId('submit-auth');
    fireEvent.press(submitButton);
    
    await waitFor(() => {
      expect(getByText('Unable to connect. Please check your internet connection.')).toBeTruthy();
    });
  });
});
