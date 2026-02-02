import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius, Shadows, Gradients, Typography } from '@/constants/theme';

interface TimeStatusCardProps {
  title: string;
  hours: number;
  totalThreshold: number;
  isMet: boolean;
  type: 'today' | 'week';
}

export const TimeStatusCard: React.FC<TimeStatusCardProps> = ({
  title,
  hours,
  totalThreshold,
  isMet,
  type,
}) => {
  const percentage = Math.min((hours / totalThreshold) * 100, 100);
  const isClose = percentage >= 75 && !isMet;

  // Format hours to 1 decimal place
  const formattedHours = hours.toFixed(1);
  const formattedThreshold = totalThreshold.toFixed(1);

  // Determine colors based on status
  const progressColor = isMet
    ? Colors.success
    : isClose
    ? Colors.warning
    : Colors.primaryPurple;

  const gradientColors = isMet
    ? [Colors.success, '#34D399'] // Green gradient
    : isClose
    ? [Colors.warning, '#FCD34D'] // Yellow/Orange gradient
    : Gradients.primary.colors; // Standard brand gradient

  return (
    <View style={styles.container}>
      {/* Background Gradient with low opacity */}
      <LinearGradient
        colors={['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.4)']}
        style={styles.background}
      />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <View style={[styles.badge, { backgroundColor: isMet ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 122, 89, 0.1)' }]}>
             <Text style={[styles.badgeText, { color: isMet ? Colors.success : Colors.primaryPurple }]}>
                {isMet ? 'Target Met' : `${Math.round(percentage)}%`}
             </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
            <View>
                <Text style={styles.mainValue}>{formattedHours} <Text style={styles.unit}>hrs</Text></Text>
                <Text style={styles.subValue}>of {formattedThreshold} hrs goal</Text>
            </View>
            
            {/* Visual Indicator */}
            {type === 'today' ? (
                 <View style={styles.circularProgressContainer}>
                    {/* Background Ring */}
                    <View style={styles.ringBackground} />
                    {/* Foreground Ring - simplified implementation */}
                    {/* Note: Ideally we'd use SVG for a perfect arc, but using valid border tricks for now to keep it simple without heavy deps */}
                    <View style={[styles.ringProgress, { 
                        borderColor: progressColor,
                        // Simple rotation approximation for visual effect
                        transform: [{ rotate: '45deg' }] 
                    }]} />
                     <Text style={[styles.ringText, { color: progressColor }]}>
                         {isMet ? '✓' : 'GO'}
                     </Text>
                 </View>
            ) : (
                <View style={styles.weekIconContainer}>
                     <LinearGradient
                        colors={gradientColors as readonly [string, string, ...string[]]}
                        style={styles.weekIcon}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                     >
                         <Text style={styles.weekIconText}>{isMet ? '★' : 'W'}</Text>
                     </LinearGradient>
                </View>
            )}
        </View>

        {/* Bar Progress for both (as a detailed view) */}
        <View style={styles.progressBarContainer}>
            <LinearGradient
                colors={gradientColors as readonly [string, string, ...string[]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBar, { width: `${percentage}%` }]}
            />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.large,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
    backgroundColor: '#FFFFFF', // Fallback
    minHeight: 140,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Typography.fontSize.medium,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
  },
  badgeText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.lg,
  },
  mainValue: {
    fontSize: 42,
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 48,
  },
  unit: {
    fontSize: Typography.fontSize.small,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  subValue: {
    fontSize: Typography.fontSize.body,
    color: Colors.textLight,
    marginTop: -4,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  circularProgressContainer: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  ringBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 24,
    borderWidth: 4,
    borderColor: Colors.border,
    opacity: 0.3,
  },
  ringProgress: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 24,
    borderWidth: 4,
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  ringText: {
    fontWeight: '900',
    fontSize: 12,
  },
  weekIconContainer: {
      justifyContent: 'center',
      alignItems: 'center',
  },
  weekIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      ...Shadows.button,
  },
  weekIconText: {
      color: '#FFF',
      fontSize: 20,
      fontWeight: '700',
  }
});
