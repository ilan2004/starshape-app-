/**
 * CoreProjectCard Component
 * Displays a core project with name, progress bar, and deadline (purple glow styling).
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BorderRadius, Colors, Gradients, Shadows, Spacing, Typography } from '../constants/theme';
import type { CoreProjectWithProgress } from '../types/coreProject';

interface CoreProjectCardProps {
  project: CoreProjectWithProgress;
  onPress?: () => void;
  testID?: string;
}

function formatDeadline(deadline: Date | null): string {
  if (!deadline) return 'No deadline';
  return deadline.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const CoreProjectCard: React.FC<CoreProjectCardProps> = ({
  project,
  onPress,
  testID,
}) => {
  const progressPercent = Math.round(project.progress * 100);

  return (
    <TouchableOpacity
      style={styles.wrapper}
      onPress={onPress}
      activeOpacity={0.9}
      testID={testID}
    >
      <LinearGradient
        colors={[...Gradients.orangeGlowCard.colors]}
        start={Gradients.orangeGlowCard.start}
        end={Gradients.orangeGlowCard.end}
        style={styles.card}
      >
        <View style={styles.cardInner}>
          <Text style={styles.name} numberOfLines={2}>
            {project.name}
          </Text>
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
              />
            </View>
            <Text style={styles.progressLabel}>
              {project.completedTasks} / {project.totalTasks} tasks ({progressPercent}%)
            </Text>
          </View>
          <Text style={styles.deadline}>{formatDeadline(project.deadline)}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.md,
  },
  card: {
    borderRadius: BorderRadius.large,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 89, 0.35)',
    overflow: 'hidden',
    ...Shadows.card,
  },
  cardInner: {
    padding: Spacing.lg,
  },
  name: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    marginBottom: Spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.spaceCardSoft,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.spaceAccentPurple,
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
  },
  deadline: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
  },
});
