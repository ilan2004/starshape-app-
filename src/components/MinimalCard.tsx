import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Spacing } from '../constants/theme';

interface MinimalCardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    variant?: 'default' | 'flat' | 'highlight';
}

export const MinimalCard: React.FC<MinimalCardProps> = ({
    children,
    style,
    variant = 'default'
}) => {
    const getVariantStyle = () => {
        switch (variant) {
            case 'flat':
                return styles.flat;
            case 'highlight':
                return styles.highlight;
            default:
                return styles.default;
        }
    };

    return (
        <View style={[styles.card, getVariantStyle(), style]}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        borderRadius: 24,
        padding: Spacing.xl,
        marginBottom: Spacing.lg,
    },
    default: {
        backgroundColor: '#FFFFFF',
        // Softer, deeper shadow for "floating" effect
        shadowColor: 'rgba(156, 163, 175, 0.5)', // Cool gray shadow, softer alpha
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.2,
        shadowRadius: 32,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    flat: {
        backgroundColor: '#F9FAFB',
        borderWidth: 0,
        borderRadius: 20, // Slightly smaller radius for grid items usually
    },
    highlight: {
        backgroundColor: '#FFF7ED', // Warm off-white
        borderWidth: 1.5, // Slightly thicker border
        borderColor: 'rgba(255, 122, 89, 0.3)', // Coral border
        shadowColor: '#FF7A59', // Warm shadow
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 6,
    },
});
