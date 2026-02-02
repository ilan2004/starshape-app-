import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert, Dimensions, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TimeTrackingService } from '@/services';
import { authService } from '@/services/AuthService';
import { Colors, Spacing, Typography, Gradients } from '@/constants/theme';
import { CircularTimer } from '@/components/CircularTimer';
import { StatsStrip } from '@/components/StatsStrip';
import { MinimalCard } from '@/components/MinimalCard';
import { AmbientBackground } from '@/components/AmbientBackground';
import { NoiseTexture } from '@/components/NoiseTexture';
import { GradientHeader } from '@/components/GradientHeader';
import type { WorkSession, ThresholdStatus } from '@/types/timeTracking';
import { useNavigation } from '@react-navigation/native';
import { taskService } from '@/services/TaskService';
import { Task, TaskStatus } from '@/types/task';
import { TaskCard } from '@/components/TaskCard';
import { SectionHeader } from '@/components/SectionHeader';

export const TimeTrackingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [isWorking, setIsWorking] = useState(false);
  const [currentSession, setCurrentSession] = useState<WorkSession | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [thresholds, setThresholds] = useState<ThresholdStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userTasks, setUserTasks] = useState<Task[]>([]);
  const [completedTodayCount, setCompletedTodayCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    if (isWorking) {
      // Update timer every second
      const interval = setInterval(() => {
        if (currentSession) {
          const elapsed = Math.floor(
            (Date.now() - currentSession.startTime.getTime()) / 1000
          );
          setElapsedTime(elapsed);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
    return undefined;
  }, [isWorking, currentSession]);

  const loadData = async () => {
    try {
      setError(null);
      const session = await TimeTrackingService.getCurrentSession();
      setCurrentSession(session);
      setIsWorking(!!session);

      if (session) {
        const elapsed = Math.floor(
          (Date.now() - session.startTime.getTime()) / 1000
        );
        setElapsedTime(elapsed);
      }

      const user = authService.getCurrentUser();
      if (user) {
        const thresholdStatus = await TimeTrackingService.checkThresholds(
          user.id
        );
        setThresholds(thresholdStatus);

        // Fetch user tasks
        const tasks = await taskService.getTasks({ ownerId: user.id });
        const activeTasks = tasks.filter(
          (t) => t.status !== TaskStatus.COMPLETED
        );
        setUserTasks(activeTasks);

        // Fetch completed today count
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const completedToday = tasks.filter(
          (t) => t.status === TaskStatus.COMPLETED && t.completedAt && new Date(t.completedAt) >= today
        );
        setCompletedTodayCount(completedToday.length);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleToggleWork = async () => {
    try {
      setLoading(true);
      setError(null);

      if (isWorking) {
        await TimeTrackingService.endWorkSession();
        setIsWorking(false);
        setCurrentSession(null);
        setElapsedTime(0);
      } else {
        const session = await TimeTrackingService.startWorkSession();
        setCurrentSession(session);
        setIsWorking(true);
        setElapsedTime(0);
      }

      // Reload thresholds
      const user = authService.getCurrentUser();
      if (user) {
        const thresholdStatus = await TimeTrackingService.checkThresholds(
          user.id
        );
        setThresholds(thresholdStatus);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
      Alert.alert('Error', 'Failed to toggle timer.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      await taskService.completeTask(taskId);
      loadData(); // Refresh tasks
    } catch (err) {
      Alert.alert('Error', 'Failed to complete task');
    }
  };

  return (
    <View style={styles.container}>
      {/* Background Gradients */}
      <View style={styles.backgroundContainer}>
        <LinearGradient
          colors={[...Gradients.topLightGlowIntense.colors]}
          start={Gradients.topLightGlowIntense.start}
          end={Gradients.topLightGlowIntense.end}
          style={[styles.gradient, { height: Dimensions.get('window').height * 0.4 }]}
        />
        <NoiseTexture opacity={0.25} style={{ height: Dimensions.get('window').height * 0.4 }} />
        <AmbientBackground />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFFFFF"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header Content */}
        <GradientHeader
          title="Time Tracking"
          subtitle="Current Status"
          size="compact"
          showTitle={false}
          isHeroTitle
        />

        {/* Circular Timer Section */}
        <CircularTimer
          isWorking={isWorking}
          elapsedTime={elapsedTime}
          todayTotalHours={thresholds?.dailyHours || 0}
          dailyGoal={thresholds?.dailyThreshold || 8}
          loading={loading}
          onToggle={handleToggleWork}
        />

        {error && (
          <Text style={{ color: 'red', textAlign: 'center', marginBottom: 10 }}>{error}</Text>
        )}

        {/* Start/Stop Button */}
        <TouchableOpacity
          onPress={handleToggleWork}
          activeOpacity={0.8}
          disabled={loading}
          style={styles.buttonContainer}
        >
          <LinearGradient
            colors={isWorking ? ['#EF4444', '#DC2626'] : ['#FFB84D', '#FF7A59']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>
              {isWorking ? 'STOP TRACKING' : 'START TRACKING'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.seeStatsContainer}>
          <Text style={styles.seeStatsText}>SEE STATS</Text>
          {/* Chevron icon could go here */}
        </View>

        {/* Stats Strip */}
        <StatsStrip
          dailyHours={thresholds?.dailyHours || 0}
          dailyGoal={thresholds?.dailyThreshold || 8}
          weeklyHours={thresholds?.weeklyHours || 0}
          weeklyGoal={thresholds?.weeklyThreshold || 40}
          completedToday={completedTodayCount}
          totalTasks={userTasks.length + completedTodayCount}
        />

        {/* Day Rating / Encouragement Card (Placeholder for now) */}
        {/* Tasks Section */}
        <View style={styles.tasksContainer}>
          <View style={styles.sectionHeaderRow}>
            <SectionHeader title="MY TASKS" style={{ flex: 1 }} />
            <TouchableOpacity
              onPress={() => navigation.navigate('AddTask')}
              style={styles.addTaskButton}
            >
              <Ionicons name="add-circle" size={32} color={Colors.primaryPurple} />
            </TouchableOpacity>
          </View>

          {userTasks.length > 0 ? (
            userTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onPress={() =>
                  navigation.navigate('TaskDetail', { taskId: task.id })
                }
                onComplete={() => handleCompleteTask(task.id)}
              />
            ))
          ) : (
            <MinimalCard style={styles.motivationCard}>
              <View style={styles.emojiContainer}>
                <Text style={{ fontSize: 32 }}>✨</Text>
              </View>
              <Text style={styles.motivationTitle}>All caught up!</Text>
              <Text style={styles.motivationText}>
                No active tasks assigned to you. Enjoy your day!
              </Text>
            </MinimalCard>
          )}
        </View>

        {/* Spacer for bottom tab bar */}
        <View style={{ height: 100 }} />

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Background color removed to allow gradient to show
  },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
    // Removed zIndex: -1 to ensure visibility (it's first child so it stays behind scrollview naturally)
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  scrollContent: {
    flexGrow: 1,
  },

  seeStatsContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl * 2,
  },
  buttonContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    // Shadow manually applied since Shadows might not be fully compatible spread
    shadowColor: '#FF7A59',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 999,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 1.5,
  },
  seeStatsText: {
    color: '#FF7A59', // warm coral
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  tasksContainer: {
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  addTaskButton: {
    padding: Spacing.xs,
  },
  motivationCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emojiContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EAB308', // Yellow
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  motivationTitle: {
    fontSize: Typography.fontSize.headingM,
    fontFamily: Typography.fontFamily.serif,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  motivationText: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: Spacing.md,
  },
  seeMoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.success, // Greenish to match reference "SEE MORE"
    letterSpacing: 1,
  }
});
