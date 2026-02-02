/**
 * DashboardScreen Component
 * Displays team status overview with member cards, task statistics, and real-time updates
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
import { MemberStatusCard } from '../components/MemberStatusCard';
import { GradientHeader } from '../components/GradientHeader';
import { SectionHeader } from '../components/SectionHeader';
import { AmbientBackground } from '../components/AmbientBackground';
import { CoreProjectCard } from '../components/CoreProjectCard';
import { AddCoreProjectModal } from '../components/AddCoreProjectModal';
import { DashboardStats } from '../components/DashboardStats';
import { Colors, Typography, Spacing, BorderRadius, Shadows, Gradients } from '../constants/theme';
import { dashboardService } from '../services/DashboardService';
import { coreProjectService } from '../services/CoreProjectService';
import type { TeamStatus } from '../types/dashboard';
import type { CoreProjectWithProgress } from '../types/coreProject';

interface DashboardScreenProps {
  navigation?: any;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const [teamStatus, setTeamStatus] = useState<TeamStatus | null>(null);
  const [coreProjects, setCoreProjects] = useState<CoreProjectWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addProjectModalVisible, setAddProjectModalVisible] = useState(false);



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
   * Load all dashboard data
   */
  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([
      (async () => {
        try {
          const status = await dashboardService.getTeamStatus();
          setTeamStatus(status);
        } catch (e) {
          console.error('Error loading team status:', e);
          Alert.alert('Error', 'Failed to load team status. Please try again.');
        }
      })(),
      loadCoreProjects(),
    ]);
    setLoading(false);
    setRefreshing(false);
  }, [loadCoreProjects]);

  /**
   * Initial load and real-time subscription
   */
  useEffect(() => {
    loadAll();

    const unsubscribe = dashboardService.subscribeToUpdates((status) => {
      setTeamStatus(status);
    });

    return () => {
      unsubscribe();
    };
  }, [loadAll]);

  /**
   * Handle pull-to-refresh
   */
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll();
  }, [loadAll]);

  /**
   * Handle add core project submit
   */
  const handleAddCoreProject = useCallback(
    async (data: { name: string; deadline?: Date | null }) => {
      await coreProjectService.createCoreProject(data);
      await loadCoreProjects();
      Alert.alert('Success', 'Core project created');
    },
    [loadCoreProjects]
  );

  /**
   * Render loading state
   */
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  /**
   * Render empty state
   */
  if (!teamStatus) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No Data Available</Text>
        <Text style={styles.emptyText}>
          Unable to load team status. Pull down to refresh.
        </Text>
      </View>
    );
  }

  const totalWeeklyHours = teamStatus.members.reduce((sum, m) => sum + m.weeklyHours, 0);


  return (
    <View style={styles.container}>
      {/* Subtle top light gradient - 1/4 of page */}
      <LinearGradient
        colors={[...Gradients.topLightGlowIntense.colors]}
        start={Gradients.topLightGlowIntense.start}
        end={Gradients.topLightGlowIntense.end}
        style={[styles.topLightGradient, { height: Dimensions.get('window').height * 0.25 }]}
      />
      {/* Center ambient glow - Aurora effect (Bottom) */}
      <AmbientBackground variant="bottom" />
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
        testID="dashboard-screen"
      >
        <GradientHeader
          title="Team Orbit"
          subtitle="Starshape"
          size="compact"
          showTitle={false}
          style={styles.headerFullBleed}
          testID="dashboard-header"
        >


          {/* Core Projects section */}
          <View style={styles.heroContainer}>
            <SectionHeader title="Core Projects" />
            {coreProjects.length === 0 ? (
              <View style={styles.coreProjectsEmpty}>
                <Text style={styles.coreProjectsEmptyText}>No core projects yet</Text>
                <Text style={styles.coreProjectsEmptySubtext}>
                  Tap + to add a core project, or add one from the Tasks page
                </Text>
                <TouchableOpacity
                  style={styles.addProjectCta}
                  onPress={() => setAddProjectModalVisible(true)}
                  testID="add-core-project-cta"
                >
                  <Text style={styles.addProjectCtaText}>Add core project</Text>
                </TouchableOpacity>
              </View>
            ) : (
              coreProjects.map((project) => (
                <CoreProjectCard
                  key={project.id}
                  project={project}
                  onPress={() =>
                    navigation?.navigate('CoreProjectDetail', { projectId: project.id })
                  }
                  testID={`core-project-card-${project.id}`}
                />
              ))
            )}
            {/* Dashboard Stats */}
            <DashboardStats
              activeTasks={teamStatus.activeTasks}
              completedTasks={teamStatus.completedTasksThisWeek}
              weeklyHours={totalWeeklyHours}
            />
          </View>
        </GradientHeader>



        {/* Team Members Section */}
        <View style={styles.section}>
          <SectionHeader title="Team Members" />

          {teamStatus.members.map((member) => (
            <MemberStatusCard
              key={member.userId}
              member={member}
              testID={`member-card-${member.userId}`}
              onPress={() => navigation?.navigate('TeamMemberDetails', { member })}
            />
          ))}
        </View>

        {/* Last updated timestamp */}
        <Text style={styles.lastUpdated}>
          Last updated: {formatTime(teamStatus.lastUpdated)}
        </Text>
      </ScrollView>

      <AddCoreProjectModal
        visible={addProjectModalVisible}
        onClose={() => setAddProjectModalVisible(false)}
        onSubmit={handleAddCoreProject}
        testID="add-core-project-modal"
      />
    </View>
  );
};

/**
 * Format time to HH:MM:SS
 */
const formatTime = (date: Date): string => {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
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
    color: Colors.spaceTextMuted,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.spaceBackground,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  heroContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  coreProjectsEmpty: {
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  coreProjectsEmptyText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextMuted,
    marginBottom: Spacing.xs,
  },
  coreProjectsEmptySubtext: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  addProjectCta: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.pill,
    backgroundColor: '#FFB84D',
    borderWidth: 1,
    borderColor: '#FFB84D',
  },
  addProjectCtaText: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: '#000000',
  },

  headerFullBleed: {
    marginHorizontal: -Spacing.lg,
  },

  starshapeContainer: {
    marginBottom: Spacing.xl,
    alignItems: 'center',
  },
  starshapeGradient: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.large,
  },
  starshapeText: {
    fontSize: 52,
    fontFamily: 'Inter_900Black',
    color: '#FFFFFF',
    letterSpacing: -2,
    textShadowColor: 'rgba(255, 122, 89, 0.4)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.spaceCard,
    borderRadius: BorderRadius.large,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    ...Shadows.card,
  },
  statValue: {
    fontSize: Typography.fontSize.large,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
  },
  section: {
    marginTop: Spacing.lg,
  },
  lastUpdated: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
});
