import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../constants/theme';

interface StatsStripProps {
    dailyHours: number;
    dailyGoal: number;
    weeklyHours: number;
    weeklyGoal: number;
    completedToday: number;
    totalTasks: number;
}

export const StatsStrip: React.FC<StatsStripProps> = ({
    dailyHours,
    dailyGoal,
    weeklyHours,
    weeklyGoal,
    completedToday,
    totalTasks,
}) => {
    // Helper to render a card
    const renderCard = (title: string, value: string, subValue: string, progress: number, color: string) => (
        <View style={styles.card}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.progressContainer}>
                <View style={[styles.progressBar, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.valueText}>
                {value} <Text style={styles.subValue}>{subValue !== '-' ? `/ ${subValue}` : ''}</Text>
            </Text>
        </View>
    );

    return (
        <View style={styles.container}>
            {renderCard(
                'Today',
                `${dailyHours.toFixed(1)}h`,
                `${dailyGoal}h`,
                dailyGoal > 0 ? dailyHours / dailyGoal : 0,
                '#FFB84D' // Orange
            )}

            {renderCard(
                'Week',
                `${weeklyHours.toFixed(1)}h`,
                `${weeklyGoal}h`,
                weeklyGoal > 0 ? weeklyHours / weeklyGoal : 0,
                '#C084FC' // Purple
            )}

            {renderCard(
                'Tasks',
                `${completedToday}`,
                `${totalTasks}`,
                totalTasks > 0 ? completedToday / totalTasks : 0,
                '#10B981' // Green
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.md,
        marginTop: -Spacing.xl, // overlap slightly if needed, or just standard spacing
        zIndex: 10,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: BorderRadius.medium,
        padding: Spacing.md,
        width: '31%',
        alignItems: 'center',
        ...Shadows.card, // Make sure Shadows.card is valid implementation or use elevation
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    progressContainer: {
        width: '100%',
        height: 6,
        backgroundColor: '#F3F4F6',
        borderRadius: 3,
        marginBottom: Spacing.sm,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        borderRadius: 3,
    },
    valueText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    subValue: {
        fontSize: 12,
        fontWeight: '400',
        color: Colors.textSecondary,
    },
});
