/**
 * StatsScreen Component
 * Team analytics: MVP (Hall of Fame), Graphs, and Key Metrics.
 * Design: Modern Minimalist (Alma-inspired) - Light Theme, Rounded Cards, Serif Fonts.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, Alert, Dimensions, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { BarChart, ProgressChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Gradients } from '../constants/theme';
import { statsService } from '../services/StatsService';
import { MinimalCard } from '../components/MinimalCard';
import { AmbientBackground } from '../components/AmbientBackground';
import type { MemberHours } from '../types/stats';

const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

// Minimalist Chart Config
const chartConfig = {
  backgroundGradientFrom: "#FAFAFA",
  backgroundGradientTo: "#FAFAFA",
  color: (opacity = 1) => `rgba(255, 122, 89, ${opacity})`, // Primary Purple/Orange
  strokeWidth: 2,
  barPercentage: 0.6,
  decimalPlaces: 0,
  propsForLabels: {
    fontSize: 11,
    // System font is cleaner for charts
    opacity: 0.8,
    fill: Colors.textSecondary,
  },
  propsForBackgroundLines: {
    strokeDasharray: "4", // dashed lines
    stroke: "#E5E7EB", // light gray
  },
  fillShadowGradient: '#FF7A59',
  fillShadowGradientOpacity: 0.6,
};

const ringChartConfig = {
  backgroundGradientFrom: "#FFFFFF",
  backgroundGradientTo: "#FFFFFF",
  color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`, // Success Green
  strokeWidth: 8,
};

export const StatsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [mvpDay, setMvpDay] = useState<{ user: { name: string }; score: number; tasks: number; hours: number } | null>(null);
  const [mvpWeek, setMvpWeek] = useState<{ user: { name: string }; score: number; tasks: number; hours: number } | null>(null);
  const [graphData, setGraphData] = useState<{ labels: string[]; data: number[] }>({ labels: [], data: [] });
  const [hoursGraphData, setHoursGraphData] = useState<{ labels: string[]; data: number[] }>({ labels: [], data: [] });
  const [graphMode, setGraphMode] = useState<'tasks' | 'hours'>('tasks');
  const [importantStats, setImportantStats] = useState({
    totalTasksCompletedWeek: 0,
    avgTasksPerMember: 0,
    totalHoursWeek: 0,
    avgHoursPerMember: 0,
  });
  const [memberHours, setMemberHours] = useState<MemberHours[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const [
        mvpD,
        mvpW,
        gData,
        hGraphData,
        impStats,
        mHours // Keep this for detailed view
      ] = await Promise.all([
        statsService.getMVP('day'),
        statsService.getMVP('week'),
        statsService.getTeamStatsGraphData(),
        statsService.getTeamHoursGraphData(),
        statsService.getImportantStats(),
        statsService.getTeamDailyHours(new Date()),
      ]);

      setMvpDay(mvpD);
      setMvpWeek(mvpW);
      setGraphData(gData);
      setHoursGraphData(hGraphData);
      setImportantStats(impStats);
      setMemberHours(mHours);
    } catch (error) {
      console.error('Error loading stats:', error);
      Alert.alert('Error', 'Failed to load stats. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading insights...</Text>
      </View>
    );
  }

  // Calculate Ring Data (Arbitrary scaling for demo: Score / 100 or 500)
  // MVP Score usually: Tasks(10) * 10 + Hours(5) * 5 ~= 100-200 range daily
  const mvpDayFill = mvpDay ? Math.min(mvpDay.score / 200, 1) : 0;
  const mvpWeekFill = mvpWeek ? Math.min(mvpWeek.score / 1000, 1) : 0;

  return (
    <View style={styles.container}>
      {/* Intensified top light glow */}
      <LinearGradient
        colors={[...Gradients.topLightGlowIntense.colors]}
        start={Gradients.topLightGlowIntense.start}
        end={Gradients.topLightGlowIntense.end}
        style={[styles.topLightGradient, { height: screenHeight * 0.25 }]}
      />
      {/* Center ambient glow - Aurora effect */}
      <AmbientBackground />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Spacing.xl + insets.top }
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primaryPurple}
            colors={[Colors.primaryPurple]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <MaskedView
            maskElement={
              <Text style={styles.maskedTitle} numberOfLines={2}>
                Team Insights
              </Text>
            }
          >
            <LinearGradient
              colors={['#FFB84D', '#FF7A59']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={[styles.maskedTitle, { opacity: 0 }]} numberOfLines={2}>
                Team Insights
              </Text>
            </LinearGradient>
          </MaskedView>
          <Text style={styles.subtitle}>See how your team is performing today.</Text>
        </View>

        {/* Hall of Fame (MVPs) */}
        <Text style={styles.sectionTitle}>Hall of Fame</Text>
        <View style={styles.mvpContainer}>
          {/* MVP Day */}
          <MinimalCard style={styles.mvpCard} variant="default">
            <View style={styles.mvpHeaderRow}>
              <Ionicons name="trophy-outline" size={20} color="#F59E0B" />
              <Text style={styles.mvpLabel}>MVP of the Day</Text>
            </View>
            <View style={styles.mvpCardContent}>
              <View style={styles.chartContainer}>
                <ProgressChart
                  data={{ labels: [], data: [mvpDayFill] }}
                  width={64}
                  height={64}
                  strokeWidth={6}
                  radius={26}
                  chartConfig={ringChartConfig}
                  hideLegend={true}
                />
                <View style={styles.chartCenterIcon}>
                  <Ionicons name="flash" size={16} color="#10B981" />
                </View>
              </View>
              <View style={styles.mvpInfo}>
                {mvpDay ? (
                  <View>
                    <Text style={styles.mvpName}>{mvpDay.user.name}</Text>
                    <Text style={styles.mvpDetail}>{mvpDay.tasks} Tasks · {mvpDay.hours.toFixed(1)}h</Text>
                  </View>
                ) : (
                  <Text style={styles.mvpEmpty}>No data</Text>
                )}
              </View>
            </View>
          </MinimalCard>

          {/* MVP Week */}
          <MinimalCard style={styles.mvpCard} variant="highlight">
            <View style={styles.mvpHeaderRow}>
              <Ionicons name="ribbon-outline" size={20} color="#FF7A59" />
              <Text style={[styles.mvpLabel, { color: '#C2410C' }]}>MVP of the Week</Text>
            </View>
            <View style={styles.mvpCardContent}>
              <View style={styles.chartContainer}>
                <ProgressChart
                  data={{ labels: [], data: [mvpWeekFill] }}
                  width={64}
                  height={64}
                  strokeWidth={6}
                  radius={26}
                  chartConfig={{ ...ringChartConfig, color: (opacity = 1) => `rgba(255, 122, 89, ${opacity})` }}
                  hideLegend={true}
                />
                <View style={styles.chartCenterIcon}>
                  <Ionicons name="flame" size={16} color="#FF7A59" />
                </View>
              </View>
              <View style={styles.mvpInfo}>
                {mvpWeek ? (
                  <View>
                    <Text style={styles.mvpName}>{mvpWeek.user.name}</Text>
                    <Text style={styles.mvpDetail}>{mvpWeek.tasks} Tasks · {mvpWeek.hours.toFixed(1)}h</Text>
                  </View>
                ) : (
                  <Text style={styles.mvpEmpty}>No data</Text>
                )}
              </View>
            </View>
          </MinimalCard>
        </View>

        {/* Vital Stats Grid */}
        <Text style={styles.sectionTitle}>Vital Stats</Text>
        <View style={styles.statsGrid}>
          <MinimalCard style={styles.gridItem} variant="default">
            <View style={styles.gridHeader}>
              <View style={[styles.gridIcon, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="checkbox-outline" size={20} color="#2563EB" />
              </View>
            </View>
            <Text style={styles.gridValue}>{importantStats.totalTasksCompletedWeek}</Text>
            <Text style={styles.gridLabel}>Total Tasks</Text>
            <View style={styles.trendRow}>
              <Ionicons name="trending-up" size={14} color="#10B981" />
              <Text style={styles.trendText}>+12%</Text>
            </View>
          </MinimalCard>
          <MinimalCard style={styles.gridItem} variant="default">
            <View style={styles.gridHeader}>
              <View style={[styles.gridIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="people-outline" size={20} color="#D97706" />
              </View>
            </View>
            <Text style={styles.gridValue}>{importantStats.avgTasksPerMember.toFixed(1)}</Text>
            <Text style={styles.gridLabel}>Avg Tasks/User</Text>
            <View style={styles.trendRow}>
              <Ionicons name="trending-up" size={14} color="#10B981" />
              <Text style={styles.trendText}>+5%</Text>
            </View>
          </MinimalCard>
          <MinimalCard style={styles.gridItem} variant="default">
            <View style={styles.gridHeader}>
              <View style={[styles.gridIcon, { backgroundColor: '#E0E7FF' }]}>
                <Ionicons name="time-outline" size={20} color="#4F46E5" />
              </View>
            </View>
            <Text style={styles.gridValue}>{importantStats.totalHoursWeek.toFixed(0)}h</Text>
            <Text style={styles.gridLabel}>Total Hours</Text>
            <View style={styles.trendRow}>
              <Ionicons name="trending-down" size={14} color="#EF4444" />
              <Text style={[styles.trendText, { color: '#EF4444' }]}>-2%</Text>
            </View>
          </MinimalCard>
          <MinimalCard style={styles.gridItem} variant="default">
            <View style={styles.gridHeader}>
              <View style={[styles.gridIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="speedometer-outline" size={20} color="#DC2626" />
              </View>
            </View>
            <Text style={styles.gridValue}>{importantStats.avgHoursPerMember.toFixed(1)}h</Text>
            <Text style={styles.gridLabel}>Avg Hours/User</Text>
            <View style={styles.trendRow}>
              <Ionicons name="remove-outline" size={14} color="#6B7280" />
              <Text style={[styles.trendText, { color: '#6B7280' }]}>0%</Text>
            </View>
          </MinimalCard>
        </View>

        {/* Team Output Graph */}
        <Text style={styles.sectionTitle}>Weekly Output</Text>
        <MinimalCard style={{}}>
          <View style={styles.graphHeader}>
            <TouchableOpacity
              style={[styles.graphToggle, graphMode === 'tasks' && styles.graphToggleActive]}
              onPress={() => setGraphMode('tasks')}
            >
              <Text style={[styles.graphToggleText, graphMode === 'tasks' && styles.graphToggleTextActive]}>Tasks</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.graphToggle, graphMode === 'hours' && styles.graphToggleActive]}
              onPress={() => setGraphMode('hours')}
            >
              <Text style={[styles.graphToggleText, graphMode === 'hours' && styles.graphToggleTextActive]}>Hours</Text>
            </TouchableOpacity>
          </View>

          {(graphMode === 'tasks' ? graphData : hoursGraphData).labels.length > 0 ? (
            <BarChart
              data={{
                labels: (graphMode === 'tasks' ? graphData : hoursGraphData).labels,
                datasets: [{ data: (graphMode === 'tasks' ? graphData : hoursGraphData).data }],
              }}
              width={screenWidth - Spacing.xl * 2 - Spacing.lg * 2} // Card padding adjustments
              height={220}
              yAxisLabel=""
              yAxisSuffix={graphMode === 'hours' ? "h" : ""}
              chartConfig={{
                ...chartConfig,
                // Adjust bar color based on mode
                color: (opacity = 1) => graphMode === 'tasks'
                  ? `rgba(255, 122, 89, ${opacity})` // Orange/Coral for Tasks
                  : `rgba(79, 70, 229, ${opacity})` // Indigo/Purple for Hours
              }}
              style={{
                marginVertical: Spacing.sm,
                borderRadius: 16,
              }}
              showValuesOnTopOfBars
              fromZero
              withInnerLines={true}
            />
          ) : (
            <Text style={styles.cardEmpty}>No graph data available</Text>
          )}
        </MinimalCard>

        {/* Daily Breakdown */}
        <Text style={styles.sectionTitle}>Daily Breakdown</Text>
        <MinimalCard style={{}}>
          {memberHours.length === 0 ? (
            <Text style={styles.cardEmpty}>No members tracking time today.</Text>
          ) : (
            memberHours.map((m, i) => (
              <View key={m.userId} style={[
                styles.memberRow,
                i === memberHours.length - 1 && { borderBottomWidth: 0 }
              ]}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberInitials}>{m.name.charAt(0)}</Text>
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <Text style={styles.memberStatus}>Working today</Text>
                </View>
                <Text style={styles.memberHours}>
                  {m.dailyHours.toFixed(1)}h
                </Text>
              </View>
            ))
          )}
        </MinimalCard>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA', // Very light gray background
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    fontFamily: Typography.fontFamily.serif,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    paddingTop: Spacing.xl,
  },
  header: {
    marginBottom: Spacing.xl,
    // No flex row anymore as we want title on one line/block
    justifyContent: 'center',
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  headerIconText: {
    fontSize: 24,
  },
  title: {
    fontSize: Typography.fontSize.headingL,
    fontFamily: Typography.fontFamily.serif,
    color: Colors.textPrimary,
  },
  maskedTitle: {
    fontSize: 42,
    fontFamily: 'Inter_900Black',
    fontWeight: '900',
    letterSpacing: -2,
    marginTop: 0,
  },
  subtitle: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: Typography.fontSize.medium,
    fontFamily: Typography.fontFamily.serif,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  mvpContainer: {
    marginBottom: Spacing.lg,
  },
  mvpCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  mvpCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mvpInfo: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  mvpLabel: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
    fontWeight: '600',
  },
  mvpName: {
    fontSize: Typography.fontSize.medium,
    fontFamily: Typography.fontFamily.serif,
    color: Colors.textPrimary,
  },
  mvpDetail: {
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
  },
  mvpEmpty: {
    color: Colors.textLight,
    fontStyle: 'italic',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between', // Distribute items evenly
    marginBottom: Spacing.lg,
  },
  gridItem: {
    width: '48%',
    alignItems: 'flex-start', // Left align
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md, // Space between rows
  },
  gridHeader: {
    marginBottom: Spacing.sm,
  },
  gridIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  gridValue: {
    fontSize: 24,
    fontFamily: Typography.fontFamily.serif,
    color: Colors.textPrimary,
    marginBottom: 4,
    fontWeight: '700',
  },
  gridLabel: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginBottom: Spacing.sm,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 4,
  },
  mvpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  chartContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartCenterIcon: {
    position: 'absolute',
  },
  graphHeader: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    alignSelf: 'flex-start',
  },
  graphToggle: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  graphToggleActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  graphToggleText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  graphToggleTextActive: {
    color: Colors.textPrimary,
  },
  cardEmpty: {
    fontSize: Typography.fontSize.body,
    color: Colors.textLight,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF3C7', // Light orange
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  memberInitials: {
    color: '#D97706',
    fontWeight: 'bold',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: Typography.fontSize.body,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  memberStatus: {
    fontSize: Typography.fontSize.caption,
    color: Colors.textSecondary,
  },
  memberHours: {
    fontSize: Typography.fontSize.body,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  topLightGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    pointerEvents: 'none',
  },
});
