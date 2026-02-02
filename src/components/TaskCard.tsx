/**
 * TaskCard Component
 * Displays a single task with priority border, type badge, and owner avatar
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '../constants/theme';
import { Task, TaskType, PriorityLevel, TaskStatus } from '../types/task';

interface TaskCardProps {
  task: Task;
  onPress?: () => void;
  onComplete?: () => void;
  onDelete?: () => void;
  testID?: string;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onPress,
  onComplete,
  onDelete,
  testID,
}) => {
  const priorityColor = getPriorityColor(task.priority);
  const isCompleted = task.status === TaskStatus.COMPLETED;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.9}
      testID={testID}
    >
      <View style={[styles.card, isCompleted && styles.cardCompleted]}>
        {/* Left: completion checkbox (reference-inspired circular control) */}
        {onComplete ? (
          <TouchableOpacity
            onPress={onComplete}
            activeOpacity={0.85}
            style={styles.checkbox}
            testID={`${testID}-complete`}
          >
            <View
              style={[
                styles.checkboxOuter,
                { borderColor: isCompleted ? Colors.primaryPurple : Colors.divider },
                isCompleted && styles.checkboxOuterCompleted,
              ]}
            >
              {isCompleted ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.checkboxPlaceholder} />
        )}

        {/* Middle: title + metadata */}
        <View style={styles.content}>
          <Text style={[styles.title, isCompleted && styles.titleCompleted]} numberOfLines={2}>
            {task.title}
          </Text>

          <Text
            style={[styles.description, isCompleted && styles.descriptionCompleted]}
            numberOfLines={2}
          >
            {task.description}
          </Text>

          <View style={styles.metaRow}>
            {/* Type pill (keep text for tests: Team/Project/Personal) */}
            <LinearGradient
              colors={[Colors.gradientStart, Colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.typePill}
            >
              <Text style={styles.typePillText}>{getTypeLabel(task.type)}</Text>
            </LinearGradient>

            {/* Priority pill (keep text for tests: HIGH/MEDIUM/LOW/URGENT) */}
            <View style={[styles.priorityPill, { borderColor: priorityColor }]}>
              <Text style={[styles.priorityPillText, { color: priorityColor }]}>
                {task.priority.toUpperCase()}
              </Text>
            </View>

            {task.ownerId ? (
              <View style={styles.assigned}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(task.owner?.name || task.ownerId)}</Text>
                </View>
                <Text style={[styles.ownerText, { maxWidth: 80 }]} numberOfLines={1}>{task.owner?.name || 'Assigned'}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.dateText}>{formatDate(task.createdAt)}</Text>
        </View>

        {/* Right: subtle priority marker */}
        <View style={[styles.priorityMarker, { backgroundColor: priorityColor }]} />
      </View>
    </TouchableOpacity>
  );
};

/**
 * Get priority color
 */
const getPriorityColor = (priority: PriorityLevel): string => {
  switch (priority) {
    case PriorityLevel.URGENT:
      return Colors.error;
    case PriorityLevel.HIGH:
      return Colors.warning;
    case PriorityLevel.MEDIUM:
      return Colors.primaryBlue;
    case PriorityLevel.LOW:
      return Colors.textLight;
    default:
      return Colors.textLight;
  }
};

/**
 * Get type label
 */
const getTypeLabel = (type: TaskType): string => {
  switch (type) {
    case TaskType.TEAM:
      return 'Team';
    case TaskType.PROJECT:
      return 'Project';
    case TaskType.PERSONAL:
      return 'Personal';
    default:
      return type;
  }
};

/**
 * Get initials from user ID (placeholder - would use user name in real app)
 */
const getInitials = (nameOrId: string): string => {
  return nameOrId.substring(0, 2).toUpperCase();
};

/**
 * Format date to relative time string
 */
const formatDate = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks}w ago`;
  } else {
    return date.toLocaleDateString();
  }
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.large,
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    ...Shadows.card,
  },
  cardCompleted: {
    opacity: 0.92,
  },
  checkbox: {
    paddingRight: Spacing.md,
    paddingLeft: Spacing.xs,
    justifyContent: 'center',
  },
  checkboxPlaceholder: {
    width: 36,
  },
  checkboxOuter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  checkboxOuterCompleted: {
    backgroundColor: 'rgba(255, 122, 89, 0.14)',
  },
  checkmark: {
    color: Colors.primaryPurple,
    fontSize: 16,
    fontWeight: Typography.fontWeight.bold,
  },
  content: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  title: {
    fontSize: Typography.fontSize.small,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    letterSpacing: -0.1,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  description: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
    marginBottom: Spacing.md,
  },
  descriptionCompleted: {
    color: Colors.textLight,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  typePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.pill,
  },
  typePillText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  priorityPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  priorityPillText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
  },
  assigned: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primaryPurple,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 10,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  ownerText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textSecondary,
  },
  dateText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textLight,
    marginTop: Spacing.xs,
  },
  priorityMarker: {
    width: 6,
    alignSelf: 'stretch',
    borderRadius: 3,
    marginLeft: Spacing.sm,
  },
});
