/**
 * RuleFormModal Component
 * Modal for creating and editing rules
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
import { Colors, Typography, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { Rule, CreateRuleInput, UpdateRuleInput } from '../types/rulebook';

interface RuleFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreateRuleInput | UpdateRuleInput) => Promise<void>;
  rule?: Rule; // If provided, we're editing; otherwise creating
  testID?: string;
}

export const RuleFormModal: React.FC<RuleFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  rule,
  testID,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState<{
    title?: string;
    content?: string;
    category?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!rule;

  // Initialize form with rule data when editing
  useEffect(() => {
    if (rule) {
      setTitle(rule.title);
      setContent(rule.content);
      setCategory(rule.category);
    } else {
      // Reset form when creating new rule
      setTitle('');
      setContent('');
      setCategory('');
    }
    setErrors({});
  }, [rule, visible]);

  /**
   * Validate form inputs
   */
  const validate = (): boolean => {
    const newErrors: typeof errors = {};

    if (!title.trim()) {
      newErrors.title = 'Title is required';
    } else if (title.length > 200) {
      newErrors.title = 'Title must be 200 characters or less';
    }

    if (!content.trim()) {
      newErrors.content = 'Content is required';
    } else if (content.length > 10000) {
      newErrors.content = 'Content must be 10000 characters or less';
    }

    if (!category.trim()) {
      newErrors.category = 'Category is required';
    } else if (category.length > 100) {
      newErrors.category = 'Category must be 100 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const data: CreateRuleInput = {
        title: title.trim(),
        content: content.trim(),
        category: category.trim(),
      };

      await onSubmit(data);
      handleClose();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save rule'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Handle modal close
   */
  const handleClose = () => {
    setTitle('');
    setContent('');
    setCategory('');
    setErrors({});
    setIsSubmitting(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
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
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {isEditing ? 'Edit Rule' : 'New Rule'}
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              testID={`${testID}-close`}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <ScrollView
            style={styles.form}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Title"
              value={title}
              onChangeText={setTitle}
              error={errors.title}
              placeholder="Enter rule title"
              maxLength={200}
              testID={`${testID}-title-input`}
            />

            <Input
              label="Category"
              value={category}
              onChangeText={setCategory}
              error={errors.category}
              placeholder="e.g., Work Hours, Communication, Code Review"
              maxLength={100}
              testID={`${testID}-category-input`}
            />

            <Input
              label="Content"
              value={content}
              onChangeText={setContent}
              error={errors.content}
              placeholder="Enter rule content"
              multiline
              numberOfLines={8}
              maxLength={10000}
              style={styles.contentInput}
              testID={`${testID}-content-input`}
            />

            <Text style={styles.helperText}>
              {content.length} / 10000 characters
            </Text>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.cancelButton}
              testID={`${testID}-cancel`}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <GradientButton
              title={isEditing ? 'Save Changes' : 'Create Rule'}
              onPress={handleSubmit}
              loading={isSubmitting}
              style={styles.submitButton}
              testID={`${testID}-submit`}
            />
          </View>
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
    backgroundColor: Colors.cardBackground,
    borderTopLeftRadius: BorderRadius.large,
    borderTopRightRadius: BorderRadius.large,
    maxHeight: '90%',
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
  },
  closeButton: {
    padding: Spacing.sm,
  },
  closeButtonText: {
    fontSize: Typography.fontSize.medium,
    color: Colors.textSecondary,
  },
  form: {
    padding: Spacing.lg,
  },
  contentInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textLight,
    textAlign: 'right',
    marginTop: -Spacing.md,
    marginBottom: Spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.md,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.small,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelButtonText: {
    fontSize: Typography.fontSize.small,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textSecondary,
  },
  submitButton: {
    flex: 1,
  },
});
