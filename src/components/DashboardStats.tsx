import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius, Typography, Shadows, Gradients } from '../constants/theme';

interface DashboardStatsProps {
    activeTasks: number;
    completedTasks: number;
    weeklyHours: number;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
    activeTasks,
    completedTasks,
    weeklyHours,
}) => {
    return (
        <View style={styles.container}>
            {/* Active Tasks */}
            <StatCard
                label="Active Tasks"
                value={activeTasks.toString()}
            />

            {/* Completed This Week */}
            <StatCard
                label="Completed"
                subLabel="This Week"
                value={completedTasks.toString()}
            />

            {/* Total Weekly Hours */}
            <StatCard
                label="Weekly Hours"
                value={weeklyHours.toFixed(1)}
                unit="h"
            />
        </View>
    );
};

interface StatCardProps {
    label: string;
    subLabel?: string;
    value: string;
    unit?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, subLabel, value, unit }) => (
    <View style={styles.cardWrapper}>
        <LinearGradient
            colors={[...Gradients.orangeGlowCard.colors]}
            start={Gradients.orangeGlowCard.start}
            end={Gradients.orangeGlowCard.end}
            style={styles.card}
        >
            <View style={styles.cardContent}>
                <Text style={styles.value}>
                    {value}
                    {unit && <Text style={styles.unit}>{unit}</Text>}
                </Text>
                <Text style={styles.label} numberOfLines={1}>
                    {label}
                </Text>
                {subLabel && (
                    <Text style={styles.subLabel} numberOfLines={1}>
                        {subLabel}
                    </Text>
                )}
            </View>
        </LinearGradient>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.lg,
    },
    cardWrapper: {
        flex: 1,
        height: 100, // Fixed height for uniformity
    },
    card: {
        flex: 1,
        borderRadius: BorderRadius.large,
        borderWidth: 1,
        borderColor: 'rgba(255, 122, 89, 0.3)',
        ...Shadows.card,
        overflow: 'hidden',
    },
    cardContent: {
        flex: 1,
        padding: Spacing.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    value: {
        fontSize: Typography.fontSize.large,
        fontWeight: Typography.fontWeight.bold,
        color: Colors.spaceTextBright,
        marginBottom: Spacing.xs,
    },
    unit: {
        fontSize: Typography.fontSize.small,
        fontWeight: Typography.fontWeight.semibold,
        color: Colors.spaceTextMuted,
    },
    label: {
        fontSize: Typography.fontSize.caption,
        color: Colors.spaceTextMuted,
        textAlign: 'center',
        fontWeight: Typography.fontWeight.regular,
    },
    subLabel: {
        fontSize: 10,
        color: Colors.spaceTextMuted,
        textAlign: 'center',
        opacity: 0.8,
    },
});
