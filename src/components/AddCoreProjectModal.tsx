/**
 * AddCoreProjectModal Component
 * Modal for creating a new core project (name, optional deadline).
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Input } from './Input';
import { GradientButton } from './GradientButton';
import {
  Colors,
  Typography,
  BorderRadius,
  Spacing,
  Shadows,
  Gradients,
} from '../constants/theme';
import type { CreateCoreProjectInput } from '../types/coreProject';

interface AddCoreProjectModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCoreProjectInput) => Promise<void>;
  testID?: string;
}

export const AddCoreProjectModal: React.FC<AddCoreProjectModalProps> = ({
  visible,
  onClose,
  onSubmit,
  testID,
}) => {
  const [name, setName] = useState('');
  const [deadlineText, setDeadlineText] = useState('');
  const [errors, setErrors] = useState<{ name?: string; deadline?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      setName('');
      setDeadlineText('');
      setErrors({});
      setIsSubmitting(false);
    }
  }, [visible]);

  const validate = (): boolean => {
    const newErrors: { name?: string; deadline?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Project name is required';
    } else if (name.length > 200) {
      newErrors.name = 'Name must be 200 characters or less';
    }
    if (deadlineText.trim()) {
      const parsed = Date.parse(deadlineText.trim());
      if (Number.isNaN(parsed)) {
        newErrors.deadline = 'Enter a valid date (e.g. YYYY-MM-DD)';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const deadline = deadlineText.trim()
        ? new Date(deadlineText.trim())
        : undefined;
      await onSubmit({ name: name.trim(), deadline: deadline ?? null });
      onClose();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to create project'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setName('');
    setDeadlineText('');
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
      testID={testID}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Add Core Project</Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              testID={`${testID}-close`}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.form}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Project name"
              value={name}
              onChangeText={setName}
              error={errors.name}
              placeholder="Enter project name"
              maxLength={200}
              testID={`${testID}-name-input`}
            />
            <Input
              label="Deadline (optional)"
              value={deadlineText}
              onChangeText={setDeadlineText}
              error={errors.deadline}
              placeholder="e.g. 2025-12-31"
              testID={`${testID}-deadline-input`}
            />
            <GradientButton
              title={isSubmitting ? 'Creating...' : 'Create Project'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              testID={`${testID}-submit`}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
  },
  modalContent: {
    backgroundColor: Colors.spaceCard,
    borderTopLeftRadius: BorderRadius.large,
    borderTopRightRadius: BorderRadius.large,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.3)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
  closeButton: {
    padding: Spacing.sm,
  },
  closeButtonText: {
    fontSize: Typography.fontSize.medium,
    color: Colors.spaceTextMuted,
  },
  form: {
    gap: Spacing.md,
  },
});
