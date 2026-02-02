/**
 * Input Component
 * A text input with floating label and validation support
 */

import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  Animated,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { Colors, Typography, BorderRadius, Spacing } from '../constants/theme';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  containerStyle?: ViewStyle;
  testID?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  value,
  onFocus,
  onBlur,
  containerStyle,
  testID,
  ...textInputProps
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [labelAnimation] = useState(new Animated.Value(value ? 1 : 0));

  const handleFocus = (e: any) => {
    setIsFocused(true);
    Animated.timing(labelAnimation, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    if (!value) {
      Animated.timing(labelAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
    onBlur?.(e);
  };

  React.useEffect(() => {
    Animated.timing(labelAnimation, {
      toValue: value ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [value, labelAnimation]);

  const labelStyle = {
    top: labelAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [18, -8],
    }),
    fontSize: labelAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [Typography.fontSize.body, Typography.fontSize.caption],
    }),
  };

  const borderColor = error
    ? Colors.error
    : isFocused
    ? Colors.borderFocus
    : Colors.border;

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      <View style={[styles.inputContainer, { borderColor }]}>
        <Animated.Text
          style={[
            styles.label,
            labelStyle,
            isFocused && styles.labelFocused,
            error && styles.labelError,
          ]}
        >
          {label}
        </Animated.Text>
        <TextInput
          {...textInputProps}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={styles.input}
          placeholderTextColor={Colors.textLight}
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  inputContainer: {
    borderWidth: 1,
    borderRadius: BorderRadius.small,
    backgroundColor: Colors.cardBackground,
    position: 'relative',
  },
  label: {
    position: 'absolute',
    left: Spacing.lg,
    backgroundColor: Colors.cardBackground,
    paddingHorizontal: Spacing.xs,
    color: Colors.textSecondary,
  },
  labelFocused: {
    color: Colors.borderFocus,
  },
  labelError: {
    color: Colors.error,
  },
  input: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    fontSize: Typography.fontSize.body,
    color: Colors.textPrimary,
    minHeight: 56,
  },
  errorText: {
    color: Colors.error,
    fontSize: Typography.fontSize.caption,
    marginTop: Spacing.xs,
    marginLeft: Spacing.lg,
  },
});
