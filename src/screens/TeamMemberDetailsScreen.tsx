/**
 * TeamMemberDetailsScreen Component
 * Displays detailed status, projects, and statistics for a specific team member.
 */

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '../constants/theme';
import { AmbientBackground } from '../components/AmbientBackground';
import { taskService } from '../services/TaskService';
import { coreProjectService } from '../services/CoreProjectService';

interface TeamMemberDetailsScreenProps {
    navigation: any;
    route: any;
}

export const TeamMemberDetailsScreen: React.FC<TeamMemberDetailsScreenProps> = ({
    navigation,
    route
}) => {
    const { member } = route.params || {};

    const [loading, setLoading] = React.useState(true);
    const [activeProjects, setActiveProjects] = React.useState<any[]>([]);
    const [recentTasks, setRecentTasks] = React.useState<any[]>([]);
    const [efficiencyScore, setEfficiencyScore] = React.useState(0);

    // Load data
    React.useEffect(() => {
        const loadData = async () => {
            if (!member?.userId) return;

            try {
                setLoading(true);
                // Fetch user's tasks
                const tasks = await taskService.getTasks({ ownerId: member.userId });

                // Fetch all projects to get names
                // Note: In a real app we might want a specific endpoint for "User's Projects"
                const allProjects = await coreProjectService.getCoreProjects();
                const projectMap = new Map(allProjects.map(p => [p.id, p]));

                // Process projects
                const projectStats: Record<string, { total: number; completed: number; name: string }> = {};

                tasks.forEach(task => {
                    if (task.type === 'project' && task.projectId) {
                        const pid = task.projectId;
                        if (!projectStats[pid]) {
                            const pName = projectMap.get(pid)?.name || 'Unknown Project';
                            projectStats[pid] = { total: 0, completed: 0, name: pName };
                        }
                        projectStats[pid].total += 1;
                        if (task.status === 'completed') {
                            projectStats[pid].completed += 1;
                        }
                    }
                });

                // Convert to array and assign colors
                const COLORS = ['#4ADE80', '#FB923C', '#E879F9', '#818CF8', '#F472B6'];
                const projectsArr = Object.entries(projectStats).map(([id, stats], index) => ({
                    id,
                    name: stats.name,
                    progress: stats.total > 0 ? stats.completed / stats.total : 0,
                    color: COLORS[index % COLORS.length]
                }));

                setActiveProjects(projectsArr);

                // Recent tasks (top 5)
                setRecentTasks(tasks.slice(0, 5).map(t => ({
                    id: t.id,
                    title: t.title,
                    completed: t.status === 'completed'
                })));

                // Calculate efficiency (simple completed ratio for now)
                const weeklyTasks = tasks; // simplified, ideally filter by week
                const total = weeklyTasks.length;
                const completed = weeklyTasks.filter(t => t.status === 'completed').length;
                setEfficiencyScore(total > 0 ? Math.round((completed / total) * 100) : 0);

            } catch (e) {
                console.error("Error loading member details:", e);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [member?.userId]);

    const goBack = () => navigation.goBack();

    return (
        <View style={styles.container}>
            <AmbientBackground variant="bottom" />

            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={goBack} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.spaceTextBright} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Team Member Profile</Text>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Member Success Header */}
                    <View style={styles.memberHeader}>
                        <LinearGradient
                            colors={[Colors.gradientStart, Colors.gradientEnd]}
                            style={styles.avatar}
                        >
                            <Text style={styles.avatarText}>{member?.name?.substring(0, 2).toUpperCase() || 'TM'}</Text>
                        </LinearGradient>

                        <View style={styles.successBadge}>
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                        </View>

                        <Text style={styles.greetingTitle}>
                            {member?.name || 'Team Member'}, current week status overview!
                        </Text>
                    </View>

                    {/* Stats Card (Projects) */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Active Projects & Load</Text>
                        <Text style={styles.cardSubtitle}>Current workload distribution</Text>

                        {loading ? (
                            <Text style={[styles.cardSubtitle, { marginTop: 20 }]}>Loading stats...</Text>
                        ) : activeProjects.length === 0 ? (
                            <Text style={[styles.cardSubtitle, { marginTop: 20 }]}>No active project tasks found.</Text>
                        ) : (
                            <View style={styles.statsList}>
                                {activeProjects.map((project) => (
                                    <View key={project.id} style={styles.statItem}>
                                        <View style={styles.statLabelRow}>
                                            <Text style={styles.statLabel} numberOfLines={1}>{project.name}</Text>
                                            <Text style={styles.statValue}>{Math.round(project.progress * 100)}%</Text>
                                        </View>
                                        <View style={styles.progressBarBg}>
                                            <View
                                                style={[
                                                    styles.progressBarFill,
                                                    { width: `${project.progress * 100}%`, backgroundColor: project.color }
                                                ]}
                                            />
                                        </View>
                                    </View>
                                ))}

                                <View style={styles.statItem}>
                                    <View style={styles.statLabelRow}>
                                        <Text style={styles.statLabel}>Efficiency Score</Text>
                                        <Text style={styles.statValue}>{efficiencyScore} points</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View
                                            style={[
                                                styles.progressBarFill,
                                                { width: `${Math.min(efficiencyScore, 100)}%`, backgroundColor: Colors.primaryBlue }
                                            ]}
                                        />
                                    </View>
                                </View>
                            </View>
                        )}
                    </View>

                    {/* Recent Activity / Goals Card */}
                    <View style={[styles.card, styles.bottomCard]}>
                        <View style={styles.activityHeader}>
                            <Ionicons name="trophy-outline" size={32} color={Colors.primaryPurple} style={styles.activityIcon} />
                            <View style={styles.activityHeaderText}>
                                <Text style={styles.cardTitle}>Recent Activity</Text>
                                <Text style={styles.cardSubtitle}>Tasks completed this week</Text>
                            </View>
                        </View>

                        {loading ? (
                            <Text style={styles.cardSubtitle}>Loading tasks...</Text>
                        ) : recentTasks.length === 0 ? (
                            <Text style={styles.cardSubtitle}>No recent tasks.</Text>
                        ) : (
                            <View style={styles.taskList}>
                                {recentTasks.map(task => (
                                    <View key={task.id} style={styles.taskRow}>
                                        <Ionicons
                                            name={task.completed ? "checkbox" : "square-outline"}
                                            size={20}
                                            color={task.completed ? Colors.success : Colors.spaceTextMuted}
                                        />
                                        <Text style={[
                                            styles.taskTitle,
                                            task.completed && styles.taskCompleted
                                        ]}
                                            numberOfLines={1}
                                        >
                                            {task.title}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        <TouchableOpacity style={styles.actionButton}>
                            <Text style={styles.actionButtonText}>VIEW ALL TASKS</Text>
                        </TouchableOpacity>

                    </View>

                </ScrollView>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
    },
    backButton: {
        padding: Spacing.xs,
    },
    headerTitle: {
        fontSize: Typography.fontSize.body,
        fontWeight: Typography.fontWeight.semibold,
        color: Colors.spaceTextBright,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: Spacing.xxxl,
    },
    memberHeader: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
        marginTop: Spacing.lg,
    },
    avatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: -12,
        zIndex: 1,
    },
    avatarText: {
        fontSize: Typography.fontSize.large,
        fontWeight: Typography.fontWeight.bold,
        color: '#FFF',
    },
    successBadge: {
        backgroundColor: Colors.success,
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.spaceBackground,
        zIndex: 2,
        marginTop: -16,
        marginBottom: Spacing.md,
    },
    greetingTitle: {
        fontSize: Typography.fontSize.medium, // matched to lora font somewhat
        fontFamily: 'Lora_400Regular',
        color: Colors.spaceTextBright,
        textAlign: 'center',
        paddingHorizontal: Spacing.xl,
        lineHeight: 28,
    },
    card: {
        backgroundColor: Colors.spaceCard,
        borderRadius: BorderRadius.large,
        padding: Spacing.xl,
        marginBottom: Spacing.lg,
        ...Shadows.card,
        borderWidth: 1,
        borderColor: Colors.spaceBorder,
    },
    bottomCard: {
        marginTop: Spacing.sm,
    },
    cardTitle: {
        fontSize: Typography.fontSize.medium,
        fontFamily: 'Lora_400Regular', // Serif font for titles as in ref
        color: Colors.spaceTextBright,
        textAlign: 'center',
        marginBottom: Spacing.xs,
    },
    cardSubtitle: {
        fontSize: Typography.fontSize.caption,
        color: Colors.spaceTextMuted,
        textAlign: 'center',
        marginBottom: Spacing.lg,
    },
    statsList: {
        gap: Spacing.md,
    },
    statItem: {
        marginBottom: Spacing.sm,
    },
    statLabelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: Spacing.xs,
    },
    statLabel: {
        fontSize: Typography.fontSize.body,
        fontWeight: Typography.fontWeight.semibold,
        color: Colors.spaceTextBright,
    },
    statValue: {
        fontSize: Typography.fontSize.body,
        fontWeight: Typography.fontWeight.bold,
        color: Colors.spaceTextBright,
    },
    progressBarBg: {
        height: 6,
        backgroundColor: Colors.spaceCardSoft,
        borderRadius: BorderRadius.pill,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: BorderRadius.pill,
    },
    activityHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    activityIcon: {
        marginRight: Spacing.md,
    },
    activityHeaderText: {
        flex: 1,
    },
    taskList: {
        gap: Spacing.sm,
        marginBottom: Spacing.lg,
    },
    taskRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    taskTitle: {
        fontSize: Typography.fontSize.body,
        color: Colors.spaceTextBright,
    },
    taskCompleted: {
        color: Colors.spaceTextMuted,
        textDecorationLine: 'line-through',
    },
    actionButton: {
        backgroundColor: Colors.success,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.medium,
        alignItems: 'center',
        marginTop: Spacing.sm,
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontWeight: Typography.fontWeight.bold,
        fontSize: Typography.fontSize.body,
    }
});
