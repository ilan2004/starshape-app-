/**
 * CoreProjectDetailScreen Component
 * Shows a core project with progress bar, deadline, and tasks. Add task with projectId pre-set.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TaskCard } from '../components/TaskCard';
import { TaskFormModal } from '../components/TaskFormModal';
import { AmbientBackground } from '../components/AmbientBackground';
import { Colors, Typography, Spacing, BorderRadius, Shadows, Gradients } from '../constants/theme';
import { coreProjectService } from '../services/CoreProjectService';
import { taskService } from '../services/TaskService';
import type { CoreProjectWithProgress } from '../types/coreProject';
import type { Task } from '../types/task';
import { TaskType, PriorityLevel } from '../types/task';
import type { CreateTaskInput, UpdateTaskInput } from '../types/task';

interface CoreProjectDetailScreenProps {
  route: { params: { projectId: string } };
  navigation: any;
}

function formatDeadline(deadline: Date | null): string {
  if (!deadline) return 'No deadline';
  return deadline.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const CoreProjectDetailScreen: React.FC<CoreProjectDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const { projectId } = route.params;
  const [project, setProject] = useState<CoreProjectWithProgress | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);

  const loadProjectAndTasks = useCallback(async () => {
    try {
      const [proj, taskList] = await Promise.all([
        coreProjectService.getCoreProjectWithProgress(projectId),
        coreProjectService.getTasksByProjectId(projectId),
      ]);
      setProject(proj ?? null);
      setTasks(taskList);
    } catch (error) {
      console.error('Error loading project:', error);
      Alert.alert('Error', 'Failed to load project. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProjectAndTasks();
  }, [loadProjectAndTasks]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadProjectAndTasks();
  }, [loadProjectAndTasks]);

  const handleAddTask = () => {
    setTaskModalVisible(true);
  };

  const handleTaskPress = (task: Task) => {
    navigation.navigate('TaskDetail', { taskId: task.id });
  };

  const handleCompleteTask = async (task: Task) => {
    try {
      await taskService.completeTask(task.id);
      await loadProjectAndTasks();
      Alert.alert('Success', 'Task marked as complete');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to complete task'
      );
    }
  };

  const handleSubmitTask = async (data: CreateTaskInput | UpdateTaskInput) => {
    try {
      await taskService.createTask({
        ...data,
        type: TaskType.PROJECT,
        projectId,
        priority: data.priority ?? PriorityLevel.MEDIUM,
        title: data.title || '',
        description: data.description || '',
      });
      await loadProjectAndTasks();
      setTaskModalVisible(false);
      Alert.alert('Success', 'Task created');
    } catch (error) {
      throw error;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading project...</Text>
      </View>
    );
  }

  if (!project) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Project not found</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const progressPercent = Math.round(project.progress * 100);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[...Gradients.topLightGlowIntense.colors]}
        start={Gradients.topLightGlowIntense.start}
        end={Gradients.topLightGlowIntense.end}
        style={[styles.topGradient, { height: Dimensions.get('window').height * 0.25 }]}
      />
      {/* Center ambient glow - Aurora effect */}
      <AmbientBackground />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primaryPurple}
            colors={[Colors.primaryPurple]}
          />
        }
        showsVerticalScrollIndicator={false}
        testID="core-project-detail-screen"
      >
        <View style={styles.card}>
          <Text style={styles.projectName}>{project.name}</Text>
          <Text style={styles.deadline}>{formatDeadline(project.deadline)}</Text>
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
              />
            </View>
            <Text style={styles.progressLabel}>
              {project.completedTasks} / {project.totalTasks} tasks ({progressPercent}%)
            </Text>
          </View>
        </View>

        <View style={styles.tasksSection}>
          <View style={styles.tasksHeader}>
            <Text style={styles.tasksTitle}>Tasks</Text>
            <TouchableOpacity
              style={styles.addTaskButton}
              onPress={handleAddTask}
              testID="add-task-button"
            >
              <Text style={styles.addTaskButtonText}>+ Add task</Text>
            </TouchableOpacity>
          </View>
          {tasks.length === 0 ? (
            <View style={styles.tasksEmpty}>
              <Text style={styles.tasksEmptyText}>No tasks yet</Text>
              <Text style={styles.tasksEmptySubtext}>
                Tap "Add task" to create a task for this project
              </Text>
            </View>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onPress={() => handleTaskPress(task)}
                onComplete={() => handleCompleteTask(task)}
                testID={`task-card-${task.id}`}
              />
            ))
          )}
        </View>
      </ScrollView>

      <TaskFormModal
        visible={taskModalVisible}
        onClose={() => setTaskModalVisible(false)}
        onSubmit={handleSubmitTask}
        testID="task-form-modal"
        initialProjectId={projectId}
        initialType={TaskType.PROJECT}
      />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.spaceBackground,
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.spaceBackground,
    padding: Spacing.xl,
  },
  emptyTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.lg,
  },
  backButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.pill,
    backgroundColor: 'rgba(255, 122, 89, 0.25)',
  },
  backButtonText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextBright,
    fontWeight: Typography.fontWeight.semibold,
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
    marginBottom: Spacing.xl,
    ...Shadows.card,
  },
  projectName: {
    fontSize: Typography.fontSize.large,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.xs,
  },
  deadline: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    marginBottom: Spacing.md,
  },
  progressSection: {
    marginTop: Spacing.sm,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.spaceCardSoft,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.spaceAccentPurple,
    borderRadius: 5,
  },
  progressLabel: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
  },
  tasksSection: {
    marginTop: Spacing.md,
  },
  tasksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  tasksTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
  addTaskButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.pill,
    backgroundColor: 'rgba(255, 122, 89, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.5)',
  },
  addTaskButtonText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
  tasksEmpty: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  tasksEmptyText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    marginBottom: Spacing.xs,
  },
  tasksEmptySubtext: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
  },
});
