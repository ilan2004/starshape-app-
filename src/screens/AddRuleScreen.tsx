/**
 * AddRuleScreen Component
 * Full-screen form for creating a new rule (title, content, category). Purple glow header.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Input } from '../components/Input';
import { GradientButton } from '../components/GradientButton';
import {
  Colors,
  Typography,
  BorderRadius,
  Spacing,
  Shadows,
  Gradients,
} from '../constants/theme';
import { rulebookService } from '../services/RulebookService';
import type { CreateRuleInput } from '../types/rulebook';

interface AddRuleScreenProps {
  navigation: any;
}

export const AddRuleScreen: React.FC<AddRuleScreenProps> = ({ navigation }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState<{ title?: string; content?: string; category?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const newErrors: { title?: string; content?: string; category?: string } = {};
    if (!title.trim()) newErrors.title = 'Title is required';
    else if (title.length > 200) newErrors.title = 'Title must be 200 characters or less';
    if (!content.trim()) newErrors.content = 'Content is required';
    else if (content.length > 10000) newErrors.content = 'Content must be 10000 characters or less';
    if (!category.trim()) newErrors.category = 'Category is required';
    else if (category.length > 100) newErrors.category = 'Category must be 100 characters or less';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const data: CreateRuleInput = {
        title: title.trim(),
        content: content.trim(),
        category: category.trim(),
      };
      await rulebookService.createRule(data);
      Alert.alert('Success', 'Rule created successfully');
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to create rule'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[...Gradients.topLightGlow.colors]}
        start={Gradients.topLightGlow.start}
        end={Gradients.topLightGlow.end}
        style={[styles.topGradient, { height: Dimensions.get('window').height * 0.2 }]}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          testID="add-rule-screen"
        >
          <View style={styles.card}>
            <Input
              label="Title"
              value={title}
              onChangeText={setTitle}
              error={errors.title}
              placeholder="Enter rule title"
              maxLength={200}
              testID="add-rule-title-input"
            />
            <Input
              label="Category"
              value={category}
              onChangeText={setCategory}
              error={errors.category}
              placeholder="e.g., Work Hours, Communication"
              maxLength={100}
              testID="add-rule-category-input"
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
              testID="add-rule-content-input"
            />
            <Text style={styles.helperText}>{content.length} / 10000 characters</Text>
            <GradientButton
              title={isSubmitting ? 'Creating...' : 'Create Rule'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              testID="add-rule-submit"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.spaceBackground,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    pointerEvents: 'none',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  card: {
    backgroundColor: 'rgba(255, 122, 89, 0.12)',
    borderRadius: BorderRadius.large,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.35)',
    padding: Spacing.lg,
    ...Shadows.card,
  },
  contentInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
    textAlign: 'right',
    marginTop: -Spacing.md,
    marginBottom: Spacing.lg,
  },
});
