/**
 * TaskDetailScreen Component
 * Displays detailed task information with comments section
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Input } from '../components/Input';
import { GradientButton } from '../components/GradientButton';
import { Colors, Typography, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { taskService } from '../services/TaskService';
import { Task, Comment, TaskType, PriorityLevel, TaskStatus } from '../types/task';

interface TaskDetailScreenProps {
  route: {
    params: {
      taskId: string;
    };
  };
  navigation: any;
}

export const TaskDetailScreen: React.FC<TaskDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const { taskId } = route.params;
  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  /**
   * Load task details
   */
  const loadTask = useCallback(async () => {
    try {
      // In a real app, we'd have a getTaskById method
      // For now, we'll get all tasks and filter
      const tasks = await taskService.getTasks();
      const foundTask = tasks.find(t => t.id === taskId);

      if (!foundTask) {
        Alert.alert('Error', 'Task not found');
        navigation.goBack();
        return;
      }

      setTask(foundTask);
    } catch (error) {
      console.error('Error loading task:', error);
      Alert.alert('Error', 'Failed to load task details');
    } finally {
      setLoading(false);
    }
  }, [taskId, navigation]);

  /**
   * Initial load
   */
  useEffect(() => {
    loadTask();
  }, [loadTask]);

  /**
   * Handle complete task
   */
  const handleComplete = async () => {
    if (!task) return;

    try {
      await taskService.completeTask(task.id);
      await loadTask();
      Alert.alert('Success', 'Task marked as complete');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to complete task'
      );
    }
  };

  /**
   * Handle delete task
   */
  const handleDelete = () => {
    if (!task) return;

    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await taskService.deleteTask(task.id);
              Alert.alert('Success', 'Task deleted successfully');
              navigation.goBack();
            } catch (error) {
              Alert.alert(
                'Error',
                error instanceof Error ? error.message : 'Failed to delete task'
              );
            }
          },
        },
      ]
    );
  };

  /**
   * Handle add comment
   */
  const handleAddComment = async () => {
    if (!task || !commentText.trim()) return;

    setSubmittingComment(true);
    try {
      const newComment = await taskService.addComment(task.id, {
        content: commentText.trim(),
      });
      setComments([newComment, ...comments]);
      setCommentText('');
      Alert.alert('Success', 'Comment added');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to add comment'
      );
    } finally {
      setSubmittingComment(false);
    }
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
   * Format date
   */
  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  /**
   * Render loading state
   */
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading task...</Text>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Task not found</Text>
      </View>
    );
  }

  const isCompleted = task.status === TaskStatus.COMPLETED;
  const priorityColor = getPriorityColor(task.priority);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Task Card */}
        <View style={styles.taskCard}>
          {/* Priority border */}
          <View style={[styles.priorityBorder, { backgroundColor: priorityColor }]} />

          <View style={styles.taskContent}>
            {/* Badges */}
            <View style={styles.badges}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.typeBadge}
              >
                <Text style={styles.typeBadgeText}>{getTypeLabel(task.type)}</Text>
              </LinearGradient>

              <View style={[styles.priorityBadge, { backgroundColor: priorityColor }]}>
                <Text style={styles.priorityBadgeText}>{task.priority.toUpperCase()}</Text>
              </View>

              {isCompleted && (
                <View style={styles.completedBadge}>
                  <Text style={styles.completedBadgeText}>✓ COMPLETED</Text>
                </View>
              )}
            </View>

            {/* Title */}
            <Text style={[styles.title, isCompleted && styles.titleCompleted]}>
              {task.title}
            </Text>

            {/* Description */}
            <Text style={[styles.description, isCompleted && styles.descriptionCompleted]}>
              {task.description}
            </Text>

            {/* Metadata */}
            <View style={styles.metadata}>
              <View style={styles.metadataRow}>
                <Text style={styles.metadataLabel}>Created:</Text>
                <Text style={styles.metadataValue}>{formatDate(task.createdAt)}</Text>
              </View>

              {task.completedAt && (
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataLabel}>Completed:</Text>
                  <Text style={styles.metadataValue}>{formatDate(task.completedAt)}</Text>
                </View>
              )}

              <View style={styles.metadataRow}>
                <Text style={styles.metadataLabel}>Owner:</Text>
                <Text style={styles.metadataValue}>{task.owner?.name || task.ownerId || 'Unassigned'}</Text>
              </View>

              {task.projectId && (
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataLabel}>Project:</Text>
                  <Text style={styles.metadataValue}>{task.projectId}</Text>
                </View>
              )}
            </View>

            {/* Actions */}
            {!isCompleted && (
              <View style={styles.actions}>
                <GradientButton
                  title="Mark Complete"
                  onPress={handleComplete}
                  style={styles.actionButton}
                  testID="complete-button"
                />
                <TouchableOpacity
                  onPress={handleDelete}
                  style={styles.deleteButton}
                  testID="delete-button"
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Comments Section */}
        <View style={styles.commentsSection}>
          <Text style={styles.sectionTitle}>Comments ({comments.length})</Text>

          {/* Add Comment */}
          <View style={styles.addCommentCard}>
            <Input
              label="Add a comment"
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Write your comment..."
              multiline
              numberOfLines={3}
              maxLength={5000}
              testID="comment-input"
            />
            <GradientButton
              title="Post Comment"
              onPress={handleAddComment}
              loading={submittingComment}
              disabled={!commentText.trim()}
              testID="post-comment-button"
            />
          </View>

          {/* Comments List */}
          {comments.length === 0 ? (
            <View style={styles.emptyComments}>
              <Text style={styles.emptyCommentsText}>No comments yet</Text>
            </View>
          ) : (
            comments.map((comment) => (
              <View key={comment.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.commentAvatarText}>
                      {comment.userId.substring(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.commentMeta}>
                    <Text style={styles.commentAuthor}>{comment.userId}</Text>
                    <Text style={styles.commentDate}>{formatDate(comment.createdAt)}</Text>
                  </View>
                </View>
                <Text style={styles.commentContent}>{comment.content}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView >
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
  },
  errorText: {
    fontSize: Typography.fontSize.body,
    color: Colors.error,
  },
  scrollView: {
    flex: 1,
  },
  taskCard: {
    backgroundColor: Colors.cardBackground,
    margin: Spacing.lg,
    borderRadius: BorderRadius.medium,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Shadows.card,
  },
  priorityBorder: {
    width: 4,
  },
  taskContent: {
    flex: 1,
    padding: Spacing.lg,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  typeBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
  },
  typeBadgeText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  priorityBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
  },
  priorityBadgeText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  completedBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
    backgroundColor: Colors.success,
  },
  completedBadgeText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  title: {
    fontSize: Typography.fontSize.large,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  description: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
    marginBottom: Spacing.lg,
  },
  descriptionCompleted: {
    color: Colors.textLight,
  },
  metadata: {
    marginBottom: Spacing.lg,
  },
  metadataRow: {
    flexDirection: 'row',
    marginBottom: Spacing.xs,
  },
  metadataLabel: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textSecondary,
    width: 100,
  },
  metadataValue: {
    fontSize: Typography.fontSize.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  deleteButton: {
    flex: 1,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.small,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  deleteButtonText: {
    fontSize: Typography.fontSize.small,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.error,
  },
  commentsSection: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  addCommentCard: {
    backgroundColor: Colors.cardBackground,
    padding: Spacing.lg,
    borderRadius: BorderRadius.medium,
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  emptyComments: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyCommentsText: {
    fontSize: Typography.fontSize.body,
    color: Colors.textLight,
  },
  commentCard: {
    backgroundColor: Colors.cardBackground,
    padding: Spacing.lg,
    borderRadius: BorderRadius.medium,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryPurple,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  commentAvatarText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  commentMeta: {
    flex: 1,
  },
  commentAuthor: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
  },
  commentDate: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textLight,
  },
  commentContent: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
  },
});
