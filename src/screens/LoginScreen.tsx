/**
 * LoginScreen Component
 * Provides email/password authentication with modern gradient design
 * 
 * Requirements:
 * - 9.1: Authenticate users through Supabase authentication
 * - 9.2: Require valid credentials for application access
 * - 9.7: Display error messages when authentication fails
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { authService } from '../services/AuthService';
import { GradientButton } from '../components/GradientButton';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { Colors, Typography, Spacing } from '../constants/theme';

interface LoginScreenProps {
  onLoginSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [nameError, setNameError] = useState('');
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  /**
   * Validate name
   */
  const validateName = (name: string): boolean => {
    if (!name) {
      setNameError('Name is required');
      return false;
    }
    if (name.length < 2) {
      setNameError('Name must be at least 2 characters');
      return false;
    }
    setNameError('');
    return true;
  };

  /**
   * Validate email format
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError('Email is required');
      return false;
    }
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  /**
   * Validate password
   */
  const validatePassword = (password: string): boolean => {
    if (!password) {
      setPasswordError('Password is required');
      return false;
    }
    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return false;
    }
    setPasswordError('');
    return true;
  };

  /**
   * Handle form submission
   */
  const handleAuth = async () => {
    // Clear previous errors
    setGeneralError('');
    
    // Validate inputs
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isNameValid = isSignUp ? validateName(name) : true;

    if (!isEmailValid || !isPasswordValid || !isNameValid) {
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        console.log('[LoginScreen] Attempting sign up...');
        // Attempt to sign up
        await authService.signUp(email, password, name);
        console.log('[LoginScreen] Sign up successful');
      } else {
        console.log('[LoginScreen] Attempting sign in...');
        // Attempt to sign in
        await authService.signIn(email, password);
        console.log('[LoginScreen] Sign in successful');
      }
      
      // Success - call callback if provided
      onLoginSuccess?.();
    } catch (error) {
      // Log the full error for debugging
      console.error('[LoginScreen] Authentication error:', error);
      console.error('[LoginScreen] Error type:', typeof error);
      console.error('[LoginScreen] Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        raw: error,
      });
      
      // Handle authentication errors
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
      
      if (errorMessage.includes('Invalid login credentials')) {
        setGeneralError('Invalid email or password. Please try again.');
      } else if (errorMessage.includes('Email not confirmed')) {
        setGeneralError('Please verify your email address before logging in.');
      } else if (errorMessage.includes('already registered')) {
        setGeneralError('This email is already registered. Please sign in instead.');
      } else if (errorMessage.includes('network')) {
        setGeneralError('Unable to connect. Please check your internet connection.');
      } else if (errorMessage.includes('verify your account')) {
        setGeneralError(errorMessage); // Show the email verification message as-is
      } else {
        setGeneralError(isSignUp ? 'Sign up failed. Please try again.' : 'Authentication failed. Please try again.');
      }
      
      // Also show alert for better visibility
      Alert.alert(
        isSignUp ? 'Sign Up Failed' : 'Login Failed', 
        errorMessage,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  /**
   * Toggle between sign in and sign up
   */
  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setGeneralError('');
    setEmailError('');
    setPasswordError('');
    setNameError('');
  };

  /**
   * Handle name input change
   */
  const handleNameChange = (text: string) => {
    setName(text);
    if (nameError) {
      setNameError('');
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  /**
   * Handle email input change
   */
  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) {
      setEmailError('');
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  /**
   * Handle password input change
   */
  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (passwordError) {
      setPasswordError('');
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            {/* App Title */}
            <View style={styles.header}>
              <Text style={styles.title}>Starshape</Text>
              <Text style={styles.subtitle}>Team Manager</Text>
            </View>

            {/* Login Card */}
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>
                {isSignUp ? 'Create Account' : 'Welcome Back'}
              </Text>
              <Text style={styles.cardSubtitle}>
                {isSignUp
                  ? 'Sign up to join your team'
                  : 'Sign in to continue to your team'}
              </Text>

              {/* General Error Message */}
              {generalError ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{generalError}</Text>
                </View>
              ) : null}

              {/* Name Input (Sign Up Only) */}
              {isSignUp && (
                <Input
                  label="Full Name"
                  value={name}
                  onChangeText={handleNameChange}
                  error={nameError}
                  autoCapitalize="words"
                  autoCorrect={false}
                  testID="name-input"
                />
              )}

              {/* Email Input */}
              <Input
                label="Email"
                value={email}
                onChangeText={handleEmailChange}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                testID="email-input"
              />

              {/* Password Input */}
              <Input
                label="Password"
                value={password}
                onChangeText={handlePasswordChange}
                error={passwordError}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                testID="password-input"
              />

              {/* Auth Button */}
              <GradientButton
                title={isSignUp ? 'Sign Up' : 'Sign In'}
                onPress={handleAuth}
                loading={loading}
                disabled={loading}
                style={styles.loginButton}
                testID="submit-auth"
              />

              {/* Toggle Mode Button */}
              <View style={styles.toggleContainer}>
                <Text style={styles.toggleText}>
                  {isSignUp
                    ? 'Already have an account? '
                    : "Don't have an account? "}
                </Text>
                <Text
                  style={styles.toggleLink}
                  onPress={toggleMode}
                  testID="toggle-mode"
                >
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </Text>
              </View>
            </Card>

            {/* Footer */}
            <Text style={styles.footer}>
              Starshape Team Manager v1.0
            </Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  title: {
    fontSize: Typography.fontSize.large + 8,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.cardBackground,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
    opacity: 0.9,
  },
  card: {
    marginBottom: Spacing.xl,
  },
  cardTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  cardSubtitle: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  errorContainer: {
    backgroundColor: Colors.error + '15',
    borderRadius: Spacing.sm,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    color: Colors.error,
    fontSize: Typography.fontSize.body,
    textAlign: 'center',
  },
  loginButton: {
    marginTop: Spacing.lg,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  toggleText: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
  },
  toggleLink: {
    fontSize: Typography.fontSize.body,
    color: Colors.primaryPurple,
    fontWeight: Typography.fontWeight.semibold,
  },
  footer: {
    fontSize: Typography.fontSize.caption,
    color: Colors.cardBackground,
    textAlign: 'center',
    opacity: 0.7,
  },
});
