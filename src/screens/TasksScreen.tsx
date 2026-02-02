/**
 * TasksScreen Component
 * Displays tasks with tabbed view (All/Team/Project/Personal) and filtering
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { TaskCard } from '../components/TaskCard';
import { TaskFormModal } from '../components/TaskFormModal';
import { AddCoreProjectModal } from '../components/AddCoreProjectModal';
import { DayStepper } from '../components/DayStepper';
import { GradientHeader } from '../components/GradientHeader';
import { SectionHeader } from '../components/SectionHeader';
import { Colors, Typography, Spacing, BorderRadius, Shadows, Gradients } from '../constants/theme';
import { taskService } from '../services/TaskService';
import { coreProjectService } from '../services/CoreProjectService';
import { Task, TaskType, TaskStatus, PriorityLevel, CreateTaskInput, UpdateTaskInput } from '../types/task';
import { CoreProjectCard } from '../components/CoreProjectCard';
import type { CoreProjectWithProgress } from '../types/coreProject';

type TabType = 'all' | 'team' | 'project' | 'personal';
type SortType = 'date' | 'priority' | 'status';

interface TasksScreenProps {
  navigation: any;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({ navigation }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [coreProjects, setCoreProjects] = useState<CoreProjectWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [addProjectModalVisible, setAddProjectModalVisible] = useState(false);
  const [selectedTab, setSelectedTab] = useState<TabType>('all');
  const [sortBy, setSortBy] = useState<SortType>('date');
  const [showCompleted, setShowCompleted] = useState(true);

  /**
   * Load tasks from service
   */
  const loadTasks = useCallback(async () => {
    try {
      const fetchedTasks = await taskService.getTasks();
      setTasks(fetchedTasks);
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert(
        'Error',
        'Failed to load tasks. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /**
   * Load core projects from service
   */
  const loadCoreProjects = useCallback(async () => {
    try {
      const projects = await coreProjectService.getCoreProjects();
      setCoreProjects(projects);
    } catch (error) {
      console.error('Error loading core projects:', error);
    }
  }, []);

  /**
   * Load all data
   */
  const loadAll = useCallback(async () => {
    // Determine what to load based on needs, but simpler to just load both for now or check tab
    // Ideally we load core projects always or only when needed. Let's load always for simplicity of refresh.
    const promises = [loadTasks()];
    promises.push(loadCoreProjects());

    await Promise.all(promises);
    setLoading(false);
    setRefreshing(false);
  }, [loadTasks, loadCoreProjects]);

  /**
   * Initial load
   */
  useEffect(() => {
    loadAll();
  }, [loadAll]);

  /**
   * Filter and sort tasks when dependencies change
   */
  useEffect(() => {
    let filtered = [...tasks];

    // Filter by tab
    if (selectedTab !== 'all') {
      filtered = filtered.filter(task => {
        switch (selectedTab) {
          case 'team':
            return task.type === TaskType.TEAM;
          case 'project':
            return task.type === TaskType.PROJECT;
          case 'personal':
            return task.type === TaskType.PERSONAL;
          default:
            return true;
        }
      });
    }

    // Filter by completion status
    if (!showCompleted) {
      filtered = filtered.filter(task => task.status !== TaskStatus.COMPLETED);
    }

    // Sort tasks
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return getPriorityValue(a.priority) - getPriorityValue(b.priority);
        case 'status':
          return getStatusValue(a.status) - getStatusValue(b.status);
        case 'date':
        default:
          return b.createdAt.getTime() - a.createdAt.getTime();
      }
    });

    setFilteredTasks(filtered);
  }, [tasks, selectedTab, sortBy, showCompleted]);

  /**
   * Handle pull-to-refresh
   */
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll();
  }, [loadAll]);

  /**
   * Handle create new task (Updated to use new screen)
   */
  const handleCreateTask = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Determine type based on tab
    let type = TaskType.TEAM; // Default
    if (selectedTab === 'project') type = TaskType.PROJECT;
    if (selectedTab === 'personal') type = TaskType.PERSONAL;

    navigation.navigate('AddTask', {
      initialType: type,
    });
  };

  /**
   * Handle task press
   */
  const handleTaskPress = (task: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('TaskDetail', { taskId: task.id });
  };

  /**
   * Handle complete task
   */
  const handleCompleteTask = async (task: Task) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await taskService.completeTask(task.id);
      await loadTasks();
      Alert.alert('Success', 'Task marked as complete');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to complete task'
      );
    }
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (data: CreateTaskInput | UpdateTaskInput) => {
    try {
      await taskService.createTask(data as CreateTaskInput);
      await loadTasks();
      Alert.alert('Success', 'Task created successfully');
    } catch (error) {
      throw error; // Let the modal handle the error display
    }
  };

  /**
   * Get priority value for sorting
   */
  const getPriorityValue = (priority: PriorityLevel): number => {
    switch (priority) {
      case PriorityLevel.URGENT:
        return 0;
      case PriorityLevel.HIGH:
        return 1;
      case PriorityLevel.MEDIUM:
        return 2;
      case PriorityLevel.LOW:
        return 3;
      default:
        return 4;
    }
  };

  /**
   * Get status value for sorting
   */
  const getStatusValue = (status: TaskStatus): number => {
    switch (status) {
      case TaskStatus.IN_PROGRESS:
        return 0;
      case TaskStatus.TODO:
        return 1;
      case TaskStatus.COMPLETED:
        return 2;
      default:
        return 3;
    }
  };

  /**
   * Render empty state
   */
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No Tasks</Text>
      <Text style={styles.emptyStateText}>
        Tap the + button to create your first task
      </Text>
    </View>
  );

  /**
   * Render task item
   */
  const renderTask = ({ item }: { item: Task }) => (
    <TaskCard
      task={item}
      onPress={() => handleTaskPress(item)}
      onComplete={() => handleCompleteTask(item)}
      testID={`task-card-${item.id}`}
    />
  );

  /**
   * Render list header (Core Projects)
   */
  const renderListHeader = () => {
    if (selectedTab !== 'project') return null;

    return (
      <View style={styles.projectsSection}>
        <SectionHeader title="Core Projects" />
        {coreProjects.length === 0 ? (
          <View style={styles.coreProjectsEmpty}>
            <Text style={styles.coreProjectsEmptyText}>No core projects yet</Text>
            <TouchableOpacity
              style={styles.addProjectCta}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setAddProjectModalVisible(true);
              }}
              testID="add-core-project-cta-empty"
            >
              <Text style={styles.addProjectCtaText}>Add core project</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.projectsList}>
            {coreProjects.map((project) => (
              <CoreProjectCard
                key={project.id}
                project={project}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  navigation?.navigate('CoreProjectDetail', { projectId: project.id });
                }}
                testID={`core-project-card-${project.id}`}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  /**
   * Render loading state
   */
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading tasks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Subtle top light gradient - 1/4 of page */}
      <LinearGradient
        colors={[...Gradients.topLightGlowIntense.colors]}
        start={Gradients.topLightGlowIntense.start}
        end={Gradients.topLightGlowIntense.end}
        style={[styles.topLightGradient, { height: Dimensions.get('window').height * 0.25 }]}
      />
      {/* Center ambient glow was removed as requested */}
      <GradientHeader
        title="Tasks"
        subtitle={`${filteredTasks.length} ${filteredTasks.length === 1 ? 'task' : 'tasks'}`}
        size="compact"
        showTitle={false}
        rightAccessory={
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleCreateTask}
            testID="add-task-button"
            activeOpacity={0.85}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        }
      >
        <DayStepper
          scrollEnabled={false}
          selectedKey={selectedTab}
          onSelect={(key) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedTab(key as TabType);
          }}
          items={[
            { key: 'all', label: 'All', testID: 'tab-all' },
            { key: 'team', label: 'Team', testID: 'tab-team' },
            { key: 'project', label: 'Project', testID: 'tab-project' },
            { key: 'personal', label: 'Personal', testID: 'tab-personal' },
          ]}
        />
      </GradientHeader>

      <View style={styles.filtersCard}>
        <SectionHeader title="Filters" />
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Sort by</Text>
          <TouchableOpacity
            style={[styles.filterButton, sortBy === 'date' && styles.filterButtonActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSortBy('date');
            }}
            testID="sort-date"
          >
            <Text style={[styles.filterButtonText, sortBy === 'date' && styles.filterButtonTextActive]}>
              Date
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, sortBy === 'priority' && styles.filterButtonActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSortBy('priority');
            }}
            testID="sort-priority"
          >
            <Text style={[styles.filterButtonText, sortBy === 'priority' && styles.filterButtonTextActive]}>
              Priority
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, sortBy === 'status' && styles.filterButtonActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSortBy('status');
            }}
            testID="sort-status"
          >
            <Text style={[styles.filterButtonText, sortBy === 'status' && styles.filterButtonTextActive]}>
              Status
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.toggleButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowCompleted(!showCompleted);
          }}
          testID="toggle-completed"
          activeOpacity={0.85}
        >
          <View style={[styles.toggleCheckbox, showCompleted && styles.toggleCheckboxActive]}>
            {showCompleted && <Text style={styles.toggleCheckmark}>✓</Text>}
          </View>
          <Text style={styles.toggleText}>Show completed</Text>
        </TouchableOpacity>

        {selectedTab === 'project' && (
          <TouchableOpacity
            style={styles.addCoreProjectButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setAddProjectModalVisible(true);
            }}
            testID="add-core-project-from-tasks"
          >
            <Text style={styles.addCoreProjectButtonText}>+ Add core project</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filteredTasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primaryPurple}
            colors={[Colors.primaryPurple]}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Form modal */}
      <TaskFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
        testID="task-form-modal"
      />

      <AddCoreProjectModal
        visible={addProjectModalVisible}
        onClose={() => setAddProjectModalVisible(false)}
        onSubmit={async (data) => {
          await coreProjectService.createCoreProject(data);
          setAddProjectModalVisible(false);
          await loadCoreProjects();
          Alert.alert('Success', 'Core project created');
        }}
        testID="add-core-project-modal-tasks"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.spaceBackground,
  },
  topLightGradient: {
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
    color: Colors.textSecondary,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.spaceCard,
    ...Shadows.button,
  },
  addButtonText: {
    fontSize: 28,
    color: Colors.spaceTextBright,
    fontWeight: Typography.fontWeight.semibold,
  },
  filtersCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.spaceCard,
    borderRadius: BorderRadius.large,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    ...Shadows.card,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  filterLabel: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    marginRight: Spacing.md,
  },
  filterButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    backgroundColor: Colors.spaceBackgroundAlt,
  },
  filterButtonActive: {
    backgroundColor: 'rgba(129, 140, 248, 0.24)',
    borderColor: 'rgba(129, 140, 248, 0.5)',
  },
  filterButtonText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
  },
  filterButtonTextActive: {
    color: Colors.spaceTextBright,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.spaceBorder,
    marginRight: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleCheckboxActive: {
    backgroundColor: 'rgba(129, 140, 248, 0.24)',
    borderColor: 'rgba(129, 140, 248, 0.5)',
  },
  toggleCheckmark: {
    color: Colors.primaryPurple,
    fontSize: 12,
    fontWeight: Typography.fontWeight.bold,
  },
  toggleText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
  },
  addCoreProjectButton: {
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.pill,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 122, 89, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.5)',
  },
  addCoreProjectButtonText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
  listContent: {
    padding: Spacing.lg,
    flexGrow: 1,
    paddingBottom: 120,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyStateTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.sm,
  },
  emptyStateText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
  },
  projectsSection: {
    marginBottom: Spacing.lg,
  },
  projectsList: {
    marginTop: Spacing.md,
  },
  coreProjectsEmpty: {
    padding: Spacing.lg,
    alignItems: 'center',
    backgroundColor: Colors.spaceBackgroundAlt,
    borderRadius: BorderRadius.medium,
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    borderStyle: 'dashed',
    marginTop: Spacing.sm,
  },
  coreProjectsEmptyText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    marginBottom: Spacing.md,
  },
  addProjectCta: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.pill,
    backgroundColor: 'rgba(255, 122, 89, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.5)',
  },
  addProjectCtaText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
});
