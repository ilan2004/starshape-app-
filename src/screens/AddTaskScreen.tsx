import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Animated,
  SafeAreaView,
  Keyboard,
  ScrollView,
  Modal,
  FlatList
} from 'react-native';
import { supabase } from '../config/supabase';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Colors, Spacing, Shadows, BorderRadius } from '../constants/theme';
import { taskService } from '../services/TaskService';
import { coreProjectService } from '../services/CoreProjectService';
import { TaskType, PriorityLevel } from '../types/task';
import type { CoreProjectWithProgress } from '../types/coreProject';

// Components
import { AmbientBackground } from '../components/AmbientBackground';
import { AvatarSelector } from '../components/AvatarSelector';

type AddTaskRouteProp = RouteProp<{
  AddTask: {
    initialType?: TaskType;
    initialProjectId?: string;
  };
}, 'AddTask'>;

export const AddTaskScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<AddTaskRouteProp>();

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TaskType>(TaskType.TEAM);
  const [priority, setPriority] = useState<PriorityLevel>(PriorityLevel.MEDIUM);
  const [projectId, setProjectId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data State
  const [coreProjects, setCoreProjects] = useState<CoreProjectWithProgress[]>([]);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);

  // Params to pre-fill
  const { initialType, initialProjectId } = route.params || {};

  // Animations
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (initialType) setType(initialType);
    if (initialProjectId) setProjectId(initialProjectId);

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(contentTranslateY, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Load projects if needed
    loadCoreProjects();
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setMembers(data || []);
    } catch (e) {
      console.error('Error loading members:', e);
    }
  };

  const loadCoreProjects = async () => {
    try {
      const projects = await coreProjectService.getCoreProjects();
      setCoreProjects(projects);
    } catch (error) {
      console.error('Failed to load projects', error);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) return;

    setIsSubmitting(true);
    Keyboard.dismiss();

    try {
      await taskService.createTask({
        title: title.trim(),
        description: description.trim(),
        type,
        priority,
        projectId: type === TaskType.PROJECT ? projectId : undefined,
        ownerId: ownerId || undefined,
      });

      navigation.goBack();
    } catch (error) {
      console.error('Failed to create task:', error);
      setIsSubmitting(false);
    }
  };

  const getPriorityColor = (p: PriorityLevel) => {
    switch (p) {
      case PriorityLevel.URGENT: return Colors.error;
      case PriorityLevel.HIGH: return Colors.warning;
      case PriorityLevel.MEDIUM: return Colors.primaryPurple;
      case PriorityLevel.LOW: return Colors.success;
      default: return Colors.textSecondary;
    }
  };

  const getSelectedProjectName = () => {
    if (!projectId) return 'Select Project';
    const proj = coreProjects.find(p => p.id === projectId);
    return proj ? proj.name : 'Select Project';
  };

  return (
    <View style={styles.container}>
      <AmbientBackground variant="bottom" />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoid}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.closeButton}
            >
              <Ionicons name="close-outline" size={28} color={Colors.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCreate}
              disabled={!title.trim() || isSubmitting}
              style={[
                styles.headerCreateButton,
                (!title.trim() || isSubmitting) && styles.headerCreateButtonDisabled
              ]}
            >
              <Text style={styles.headerCreateButtonText}>
                {isSubmitting ? 'Creating...' : 'Create'}
              </Text>
            </TouchableOpacity>
          </View>

          <Animated.ScrollView
            style={[styles.contentContainer, { opacity: contentOpacity, transform: [{ translateY: contentTranslateY }] }]}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.pageTitle}>Create New Task</Text>

            {/* Main Input - Title */}
            <View style={styles.inputSection}>
              <TextInput
                style={styles.mainInput}
                placeholder="What needs to be done?"
                placeholderTextColor={Colors.textSecondary}
                value={title}
                onChangeText={setTitle}
                multiline
                maxLength={140}
                selectionColor={Colors.primaryPurple}
                autoFocus={true}
              />
            </View>

            {/* Task Type Section - Large Segmented Control */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionLabel}>TASK TYPE</Text>
              <View style={styles.typeSelectorContainer}>
                {Object.values(TaskType).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeOption,
                      type === t && styles.typeOptionSelected
                    ]}
                    onPress={() => setType(t)}
                  >
                    <MaterialCommunityIcons
                      name={t === TaskType.PROJECT ? "folder-outline" : t === TaskType.TEAM ? "account-group-outline" : "account-outline"}
                      size={20}
                      color={type === t ? '#FFF' : Colors.textSecondary}
                      style={{ marginBottom: 4 }}
                    />
                    <Text style={[
                      styles.typeText,
                      type === t && styles.typeTextSelected
                    ]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Project Selector - Prominent Card (Only if Project Type) */}
            {type === TaskType.PROJECT && (
              <Animated.View style={styles.sectionContainer}>
                <Text style={styles.sectionLabel}>PROJECT</Text>
                <TouchableOpacity
                  style={styles.projectCard}
                  onPress={() => setShowProjectPicker(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.projectCardIcon}>
                    <Ionicons name="folder-open" size={24} color={Colors.primaryPurple} />
                  </View>
                  <View style={styles.projectCardContent}>
                    <Text style={styles.projectCardLabel}>Selected Project</Text>
                    <Text style={styles.projectCardValue}>
                      {getSelectedProjectName()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* Priority Section - Horizontal Pills */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionLabel}>PRIORITY</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.priorityScroll}
              >
                {Object.values(PriorityLevel).map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityChip,
                      priority === p && { backgroundColor: `${getPriorityColor(p)}25`, borderColor: getPriorityColor(p) }
                    ]}
                    onPress={() => setPriority(p)}
                  >
                    <View style={[styles.priorityDot, { backgroundColor: getPriorityColor(p) }]} />
                    <Text style={[
                      styles.priorityText,
                      priority === p && { color: getPriorityColor(p), fontWeight: '700' }
                    ]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Assignee Section - Avatar Selector */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionLabel}>ASSIGN TO</Text>
              <AvatarSelector
                members={members}
                selectedId={ownerId}
                onSelect={setOwnerId}
              />
            </View>

            {/* Description Input */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionLabel}>DETAILS & NOTES</Text>
              <View style={styles.descriptionWrapper}>
                <TextInput
                  style={styles.descriptionInput}
                  placeholder="Add details, context, or subtasks..."
                  placeholderTextColor={Colors.textLight}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  maxLength={1000}
                  selectionColor={Colors.primaryPurple}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Space at bottom for scroll */}
            <View style={{ height: 40 }} />

          </Animated.ScrollView>


        </KeyboardAvoidingView>

        {/* Project Picker Modal - Reusing existing style but cleaned up */}
        <Modal
          visible={showProjectPicker}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowProjectPicker(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowProjectPicker(false)}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Project</Text>
              <FlatList
                data={coreProjects}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.projectItem,
                      projectId === item.id && styles.projectItemSelected
                    ]}
                    onPress={() => {
                      setProjectId(item.id);
                      setShowProjectPicker(false);
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons
                        name="folder-outline"
                        size={20}
                        color={projectId === item.id ? Colors.primaryPurple : Colors.textSecondary}
                        style={{ marginRight: 10 }}
                      />
                      <Text style={[
                        styles.projectItemText,
                        projectId === item.id && styles.projectItemTextSelected
                      ]}>
                        {item.name}
                      </Text>
                    </View>
                    {projectId === item.id && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primaryPurple} />
                    )}
                  </TouchableOpacity>
                )}
                style={{ maxHeight: 400 }}
              />
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.spaceBackground,
  },
  safeArea: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeButton: {
    padding: Spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
  },
  headerCreateButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: Colors.primaryPurple,
    borderRadius: 20,
    ...Shadows.button,
  },
  headerCreateButtonDisabled: {
    opacity: 0.5,
    backgroundColor: Colors.border,
    shadowOpacity: 0,
  },
  headerCreateButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  pageTitle: {
    fontSize: 32,
    fontFamily: 'Lora_700Bold',
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
    letterSpacing: -0.5,
  },
  inputSection: {
    marginBottom: Spacing.xl,
  },
  mainInput: {
    fontSize: 24,
    color: Colors.textPrimary,
    minHeight: 60,
    textAlignVertical: 'top',
    lineHeight: 32,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    fontWeight: '500',
  },
  sectionContainer: {
    marginBottom: Spacing.xl,
  },
  sectionLabel: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: Spacing.md,
    opacity: 0.7,
  },
  typeSelectorContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: BorderRadius.large,
    padding: 4,
  },
  typeOption: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.medium,
  },
  typeOptionSelected: {
    backgroundColor: Colors.primaryPurple,
    ...Shadows.button,
  },
  typeText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  typeTextSelected: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  priorityScroll: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  priorityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  priorityText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  projectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: BorderRadius.large,
    padding: Spacing.md,
  },
  projectCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(142, 45, 226, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  projectCardContent: {
    flex: 1,
  },
  projectCardLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  projectCardValue: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  descriptionWrapper: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: BorderRadius.large,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  descriptionInput: {
    fontSize: 16,
    color: Colors.textSecondary,
    minHeight: 100,
    lineHeight: 24,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    backgroundColor: Colors.spaceCard,
    borderRadius: BorderRadius.large,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  projectItem: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.medium,
    marginBottom: Spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  projectItemSelected: {
    backgroundColor: 'rgba(142, 45, 226, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(142, 45, 226, 0.3)',
  },
  projectItemText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  projectItemTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
});
