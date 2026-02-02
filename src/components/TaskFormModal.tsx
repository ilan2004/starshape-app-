/**
 * TaskFormModal Component
 * Modal for creating and editing tasks
 */

import React, { useState, useEffect, useCallback } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../config/supabase';
import { Input } from './Input';
import { GradientButton } from './GradientButton';
import { AddCoreProjectModal } from './AddCoreProjectModal';
import { Colors, Typography, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { Task, CreateTaskInput, UpdateTaskInput, TaskType, PriorityLevel } from '../types/task';
import { coreProjectService } from '../services/CoreProjectService';
import type { CoreProjectWithProgress } from '../types/coreProject';

interface TaskFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaskInput | UpdateTaskInput) => Promise<void>;
  task?: Task; // If provided, we're editing; otherwise creating
  /** Pre-set when creating a task from a core project detail */
  initialProjectId?: string;
  initialType?: TaskType;
  testID?: string;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  task,
  initialProjectId,
  initialType,
  testID,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TaskType>(TaskType.TEAM);
  const [priority, setPriority] = useState<PriorityLevel>(PriorityLevel.MEDIUM);
  const [projectId, setProjectId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [coreProjects, setCoreProjects] = useState<CoreProjectWithProgress[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [addProjectModalVisible, setAddProjectModalVisible] = useState(false);
  const [errors, setErrors] = useState<{
    title?: string;
    description?: string;
    projectId?: string;
  }>({});
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!task;

  const loadCoreProjects = useCallback(async () => {
    if (type !== TaskType.PROJECT) return;
    setLoadingProjects(true);
    try {
      const list = await coreProjectService.getCoreProjects();
      setCoreProjects(list);
    } catch (e) {
      console.error('Error loading core projects:', e);
    } finally {
      setLoadingProjects(false);
    }
  }, [type]);

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setMembers(data || []);
    } catch (e) {
      console.error('Error loading members:', e);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      loadMembers();
      if (type === TaskType.PROJECT) {
        loadCoreProjects();
      }
    }
  }, [visible, type, loadCoreProjects, loadMembers]);

  // Initialize form with task data when editing
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setType(task.type);
      setPriority(task.priority);
      setProjectId(task.projectId || '');
      setOwnerId(task.ownerId || '');
    } else {
      // Reset form when creating new task (optionally pre-set project/type)
      setTitle('');
      setDescription('');
      setType(initialType ?? TaskType.TEAM);
      setPriority(PriorityLevel.MEDIUM);
      setProjectId(initialProjectId ?? '');
      setOwnerId('');
    }
    setErrors({});
  }, [task, visible, initialProjectId, initialType]);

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

    if (!description.trim()) {
      newErrors.description = 'Description is required';
    } else if (description.length > 2000) {
      newErrors.description = 'Description must be 2000 characters or less';
    }

    if (type === TaskType.PROJECT && !projectId.trim()) {
      newErrors.projectId = 'Project ID is required for project tasks';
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
      if (isEditing) {
        const data: UpdateTaskInput = {
          title: title.trim(),
          description: description.trim(),
          priority,
          ownerId: ownerId.trim() || undefined,
        };
        await onSubmit(data);
      } else {
        const data: CreateTaskInput = {
          title: title.trim(),
          description: description.trim(),
          type,
          priority,
          projectId: projectId.trim() || undefined,
          ownerId: ownerId.trim() || undefined,
        };
        await onSubmit(data);
      }
      handleClose();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to save task'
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
    setDescription('');
    setType(TaskType.TEAM);
    setPriority(PriorityLevel.MEDIUM);
    setProjectId('');
    setOwnerId('');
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
              {isEditing ? 'Edit Task' : 'New Task'}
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
              placeholder="Enter task title"
              maxLength={200}
              testID={`${testID}-title-input`}
            />

            <Input
              label="Description"
              value={description}
              onChangeText={setDescription}
              error={errors.description}
              placeholder="Enter task description"
              multiline
              numberOfLines={4}
              maxLength={2000}
              style={styles.descriptionInput}
              testID={`${testID}-description-input`}
            />

            {/* Task Type Selector (only for new tasks) */}
            {!isEditing && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Task Type</Text>
                <View style={styles.buttonGroup}>
                  {Object.values(TaskType).map((taskType) => (
                    <TouchableOpacity
                      key={taskType}
                      style={[
                        styles.optionButton,
                        type === taskType && styles.optionButtonSelected,
                      ]}
                      onPress={() => setType(taskType)}
                      testID={`${testID}-type-${taskType}`}
                    >
                      <Text
                        style={[
                          styles.optionButtonText,
                          type === taskType && styles.optionButtonTextSelected,
                        ]}
                      >
                        {taskType.charAt(0).toUpperCase() + taskType.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Priority Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Priority</Text>
              <View style={styles.buttonGroup}>
                {Object.values(PriorityLevel).map((priorityLevel) => (
                  <TouchableOpacity
                    key={priorityLevel}
                    style={[
                      styles.optionButton,
                      priority === priorityLevel && styles.optionButtonSelected,
                    ]}
                    onPress={() => setPriority(priorityLevel)}
                    testID={`${testID}-priority-${priorityLevel}`}
                  >
                    <Text
                      style={[
                        styles.optionButtonText,
                        priority === priorityLevel && styles.optionButtonTextSelected,
                      ]}
                    >
                      {priorityLevel.charAt(0).toUpperCase() + priorityLevel.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Core project picker (only for project tasks) */}
            {type === TaskType.PROJECT && !isEditing && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Core Project</Text>
                {loadingProjects ? (
                  <ActivityIndicator size="small" color={Colors.primaryPurple} />
                ) : (
                  <>
                    <View style={styles.projectList}>
                      {coreProjects.map((proj) => (
                        <TouchableOpacity
                          key={proj.id}
                          style={[
                            styles.projectOption,
                            projectId === proj.id && styles.projectOptionSelected,
                          ]}
                          onPress={() => setProjectId(proj.id)}
                          testID={`${testID}-project-${proj.id}`}
                        >
                          <Text
                            style={[
                              styles.projectOptionText,
                              projectId === proj.id && styles.projectOptionTextSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {proj.name}
                          </Text>
                          <Text style={styles.projectOptionProgress}>
                            {proj.completedTasks}/{proj.totalTasks}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TouchableOpacity
                      style={styles.addProjectButton}
                      onPress={() => setAddProjectModalVisible(true)}
                      testID={`${testID}-add-project`}
                    >
                      <Text style={styles.addProjectButtonText}>+ Add core project</Text>
                    </TouchableOpacity>
                    {errors.projectId ? (
                      <Text style={styles.errorText}>{errors.projectId}</Text>
                    ) : null}
                  </>
                )}
              </View>
            )}

            {/* Member Assignment Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Assign to (Optional)</Text>
              {loadingMembers ? (
                <ActivityIndicator size="small" color={Colors.primaryPurple} />
              ) : (
                <View style={[styles.projectList, { maxHeight: 120 }]}>
                  <TouchableOpacity
                    style={[
                      styles.projectOption,
                      !ownerId && styles.projectOptionSelected,
                    ]}
                    onPress={() => setOwnerId('')}
                    testID={`${testID}-member-unassigned`}
                  >
                    <Text
                      style={[
                        styles.projectOptionText,
                        !ownerId && styles.projectOptionTextSelected,
                      ]}
                    >
                      Unassigned
                    </Text>
                  </TouchableOpacity>
                  {members.map((member) => (
                    <TouchableOpacity
                      key={member.id}
                      style={[
                        styles.projectOption,
                        ownerId === member.id && styles.projectOptionSelected,
                      ]}
                      onPress={() => setOwnerId(member.id)}
                      testID={`${testID}-member-${member.id}`}
                    >
                      <Text
                        style={[
                          styles.projectOptionText,
                          ownerId === member.id && styles.projectOptionTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {member.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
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
              title={isEditing ? 'Save Changes' : 'Create Task'}
              onPress={handleSubmit}
              loading={isSubmitting}
              style={styles.submitButton}
              testID={`${testID}-submit`}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      <AddCoreProjectModal
        visible={addProjectModalVisible}
        onClose={() => setAddProjectModalVisible(false)}
        onSubmit={async (data) => {
          const created = await coreProjectService.createCoreProject(data);
          setAddProjectModalVisible(false);
          await loadCoreProjects();
          setProjectId(created.id);
          setErrors((e) => ({ ...e, projectId: undefined }));
        }}
        testID={`${testID}-add-core-project-modal`}
      />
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
  descriptionInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  buttonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  optionButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.small,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardBackground,
  },
  optionButtonSelected: {
    borderColor: Colors.primaryPurple,
    backgroundColor: Colors.primaryPurple,
  },
  optionButtonText: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    fontWeight: Typography.fontWeight.semibold,
  },
  optionButtonTextSelected: {
    color: Colors.cardBackground,
  },
  projectList: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    maxHeight: 160,
  },
  projectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.small,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  projectOptionSelected: {
    borderColor: Colors.primaryPurple,
    backgroundColor: 'rgba(129, 140, 248, 0.15)',
  },
  projectOptionText: {
    fontSize: Typography.fontSize.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  projectOptionTextSelected: {
    color: Colors.primaryPurple,
    fontWeight: Typography.fontWeight.semibold,
  },
  projectOptionProgress: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textSecondary,
    marginLeft: Spacing.sm,
  },
  addProjectButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.small,
    borderWidth: 1,
    borderColor: Colors.primaryPurple,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  addProjectButtonText: {
    fontSize: Typography.fontSize.body,
    color: Colors.primaryPurple,
    fontWeight: Typography.fontWeight.semibold,
  },
  errorText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.error,
    marginTop: Spacing.xs,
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
