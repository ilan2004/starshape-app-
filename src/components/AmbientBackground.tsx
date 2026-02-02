import React from 'react';
import { StyleSheet, Dimensions, View, ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

// Colors matching the reference "aura"
const COLORS = {
    orange: '#FFB84D',
    pink: '#FF7A59',
    yellow: '#FBBF24',
};

interface AmbientBackgroundProps {
    style?: ViewStyle;
    variant?: 'top' | 'bottom';
}

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ style, variant = 'top' }) => {
    // Coordinates based on variant
    const isBottom = variant === 'bottom';

    // Main Orange
    const orangeCy = isBottom ? '85%' : '25%';
    const orangeFy = isBottom ? '85%' : '25%';

    // Pink (Accent)
    const pinkCy = isBottom ? '75%' : '15%';
    const pinkFy = isBottom ? '75%' : '15%';

    // Yellow (Highlight)
    const yellowCy = isBottom ? '80%' : '20%';
    const yellowFy = isBottom ? '80%' : '20%';

    // Opacities based on variant (Bottom is softer/decreased as requested)
    const opacityBoost = isBottom ? 0.6 : 1.0;

    return (
        <View style={[styles.container, style]} pointerEvents="none">
            <Svg height={height} width={width} style={StyleSheet.absoluteFillObject}>
                <Defs>
                    {/* Main central warm glow (Orange) */}
                    <RadialGradient
                        id="gradOrange"
                        cx="50%"
                        cy={orangeCy}
                        rx="45%"
                        ry="30%"
                        fx="50%"
                        fy={orangeFy}
                        gradientUnits="userSpaceOnUse"
                    >
                        <Stop offset="0" stopColor={COLORS.orange} stopOpacity={0.5 * opacityBoost} />
                        <Stop offset="0.6" stopColor={COLORS.orange} stopOpacity={0.1 * opacityBoost} />
                        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                    </RadialGradient>

                    {/* Offset accent glow (Pink) - Top Left ish */}
                    <RadialGradient
                        id="gradPink"
                        cx="20%"
                        cy={pinkCy}
                        rx="40%"
                        ry="25%"
                        fx="20%"
                        fy={pinkFy}
                        gradientUnits="userSpaceOnUse"
                    >
                        <Stop offset="0" stopColor={COLORS.pink} stopOpacity={0.4 * opacityBoost} />
                        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                    </RadialGradient>

                    {/* Offset highlight glow (Yellow) - Top Right ish */}
                    <RadialGradient
                        id="gradYellow"
                        cx="80%"
                        cy={yellowCy}
                        rx="35%"
                        ry="25%"
                        fx="80%"
                        fy={yellowFy}
                        gradientUnits="userSpaceOnUse"
                    >
                        <Stop offset="0" stopColor={COLORS.yellow} stopOpacity={0.3 * opacityBoost} />
                        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                    </RadialGradient>
                </Defs>

                {/* Layer the gradients */}
                <Rect x="0" y="0" width={width} height={height} fill="url(#gradPink)" />
                <Rect x="0" y="0" width={width} height={height} fill="url(#gradYellow)" />
                <Rect x="0" y="0" width={width} height={height} fill="url(#gradOrange)" />
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 0,
        elevation: 0,
    },
});
