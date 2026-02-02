/**
 * MemberStatusCard Component
 * Displays a team member's status including avatar, name, work status, and weekly hours
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, BorderRadius, Spacing, Shadows } from '../constants/theme';
import type { MemberStatus } from '../types/dashboard';

interface MemberStatusCardProps {
  member: MemberStatus;
  dailyThreshold?: number;
  weeklyThreshold?: number;
  testID?: string;
  onPress?: () => void;
}

export const MemberStatusCard: React.FC<MemberStatusCardProps> = ({
  member,
  dailyThreshold = 6,
  weeklyThreshold = 30,
  testID,
  onPress,
}) => {
  const progressPercentage = Math.min((member.weeklyHours / weeklyThreshold) * 100, 100);
  const isOnTrack = member.weeklyHours >= weeklyThreshold * 0.75;
  const isMet = member.weeklyHours >= weeklyThreshold;

  return (
    <TouchableOpacity
      style={styles.container}
      testID={testID}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.card}>
        {/* Header with avatar and name */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={[Colors.gradientStart, Colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>{getInitials(member.name)}</Text>
            </LinearGradient>

            {/* Work status indicator */}
            {member.isWorking && (
              <View style={styles.statusIndicator} testID={`${testID}-working-indicator`}>
                <View style={styles.statusDot} />
              </View>
            )}
          </View>

          <View style={styles.nameContainer}>
            <Text style={styles.name}>{member.name}</Text>
            <Text style={styles.status}>
              {member.isWorking ? 'Working now' : 'Not working'}
            </Text>
          </View>
        </View>

        {/* Weekly hours section */}
        <View style={styles.hoursSection}>
          <View style={styles.hoursHeader}>
            <Text style={styles.hoursLabel}>Weekly Hours</Text>
            <Text style={styles.hoursValue}>
              {member.weeklyHours.toFixed(1)} / {weeklyThreshold}h
            </Text>
          </View>

          {/* Progress bar */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBarFill, { width: `${progressPercentage}%` }]}
              />
            </View>
          </View>

          {/* Status badge */}
          <View style={styles.badgeContainer}>
            {isMet ? (
              <View style={[styles.badge, styles.badgeSuccess]}>
                <Text style={styles.badgeText}>✓ Target met</Text>
              </View>
            ) : isOnTrack ? (
              <View style={[styles.badge, styles.badgeWarning]}>
                <Text style={styles.badgeText}>Almost there</Text>
              </View>
            ) : (
              <View style={[styles.badge, styles.badgeError]}>
                <Text style={styles.badgeText}>Below target</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

/**
 * Get initials from name
 */
const getInitials = (name: string): string => {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.spaceCard,
    borderRadius: BorderRadius.medium,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
  },
  nameContainer: {
    flex: 1,
  },
  name: {
    fontSize: Typography.fontSize.small,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.xs,
  },
  status: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
  },
  hoursSection: {
    marginTop: Spacing.sm,
  },
  hoursHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  hoursLabel: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
  },
  hoursValue: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
  },
  progressBarContainer: {
    marginBottom: Spacing.md,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: Colors.spaceBorder,
    borderRadius: BorderRadius.small,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: BorderRadius.small,
  },
  badgeContainer: {
    alignItems: 'flex-start',
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
  },
  badgeSuccess: {
    backgroundColor: Colors.success,
  },
  badgeWarning: {
    backgroundColor: Colors.warning,
  },
  badgeError: {
    backgroundColor: Colors.error,
  },
  badgeText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.cardBackground,
  },
});
