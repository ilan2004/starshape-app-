import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing } from '../constants/theme';

interface Member {
    id: string;
    name: string;
    avatarUrl?: string; // Optional, in case we add real images later
}

interface AvatarSelectorProps {
    members: Member[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}

export const AvatarSelector: React.FC<AvatarSelectorProps> = ({
    members,
    selectedId,
    onSelect,
}) => {
    const getInitials = (name: string) => {
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    return (
        <View style={styles.container}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Unassigned Option */}
                <TouchableOpacity
                    style={[styles.avatarWrapper, !selectedId && styles.selectedWrapper]}
                    onPress={() => onSelect('')}
                >
                    <View style={[styles.avatar, styles.unassignedAvatar]}>
                        <Text style={styles.unassignedText}>?</Text>
                    </View>
                    <Text style={[styles.name, !selectedId && styles.selectedName]}>
                        Unassigned
                    </Text>
                </TouchableOpacity>

                {members.map((member) => {
                    const isSelected = selectedId === member.id;
                    return (
                        <TouchableOpacity
                            key={member.id}
                            style={[styles.avatarWrapper, isSelected && styles.selectedWrapper]}
                            onPress={() => onSelect(member.id)}
                        >
                            <View style={[styles.avatarContainer, isSelected && styles.selectedAvatarContainer]}>
                                <LinearGradient
                                    colors={['#FF7A59', '#FFB84D']} // Warm gradient
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.avatar}
                                >
                                    <Text style={styles.avatarText}>
                                        {getInitials(member.name)}
                                    </Text>
                                </LinearGradient>
                            </View>
                            <Text
                                style={[styles.name, isSelected && styles.selectedName]}
                                numberOfLines={1}
                            >
                                {member.name.split(' ')[0]}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: Spacing.sm,
    },
    scrollContent: {
        paddingHorizontal: Spacing.sm,
        gap: Spacing.lg,
    },
    avatarWrapper: {
        alignItems: 'center',
        opacity: 0.5, // Dim inactive ones more
        transform: [{ scale: 0.9 }],
    },
    selectedWrapper: {
        opacity: 1,
        transform: [{ scale: 1 }],
    },
    avatarContainer: {
        padding: 2,
        borderRadius: 32,
        borderWidth: 2,
        borderColor: 'transparent',
        marginBottom: Spacing.xs,
    },
    selectedAvatarContainer: {
        borderColor: Colors.primaryPurple, // Glow ring
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    unassignedAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderStyle: 'dashed',
        borderColor: Colors.textSecondary,
        borderWidth: 1,
        marginBottom: Spacing.xs,
    },
    unassignedText: {
        fontSize: 24,
        color: Colors.textSecondary,
        fontWeight: '300',
    },
    avatarText: {
        fontSize: 20,
        color: '#FFF',
        fontWeight: 'bold',
    },
    name: {
        fontSize: 12,
        color: Colors.textSecondary,
        maxWidth: 70,
        textAlign: 'center',
    },
    selectedName: {
        color: Colors.textPrimary,
        fontWeight: '600',
    },
});
