import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { Typography, Spacing, Colors } from '../constants/theme';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { GradientText } from './GradientText';

interface CircularTimerProps {
    isWorking: boolean;
    elapsedTime: number; // in seconds
    todayTotalHours: number;
    dailyGoal: number; // e.g. 8 hours
    loading?: boolean;
    onToggle: () => void;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const CircularTimer: React.FC<CircularTimerProps> = ({
    isWorking,
    elapsedTime,
    todayTotalHours,
    dailyGoal,
    loading,
    onToggle,
}) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Formatting helpers
    const formatSessionTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const formatHours = (hours: number) => hours.toFixed(1);

    // Pulse animation when working
    useEffect(() => {
        if (isWorking) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.05,
                        duration: 1500,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 1500,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isWorking]);

    // Circle Dimensions
    const size = 280;
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    // Progress logic
    // If working: show indeterminate or session progress?
    // Let's show Today's progress vs Daily Goal as the ring
    const progress = Math.min(todayTotalHours / (dailyGoal || 8), 1);
    const strokeDashoffset = circumference * (1 - progress);

    return (
        <View style={styles.container}>
            {/* Center Touchable Timer */}
            <TouchableOpacity
                onPress={onToggle}
                disabled={loading}
                activeOpacity={0.9}
                style={[styles.touchable, { opacity: loading ? 0.7 : 1 }]}
            >
                <Animated.View style={[styles.circleWrapper, { transform: [{ scale: pulseAnim }] }]}>
                    {/* SVG Ring */}
                    <Svg width={size} height={size} style={styles.svg}>
                        <Defs>
                            <SvgLinearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <Stop offset="0%" stopColor="#FB923C" />
                                <Stop offset="100%" stopColor="#FB7185" />
                            </SvgLinearGradient>
                        </Defs>

                        {/* Background Ring */}
                        <Circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            stroke="rgba(255, 255, 255, 0.2)"
                            strokeWidth={strokeWidth}
                            fill="none"
                        />

                        {/* Progress Ring */}
                        <AnimatedCircle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            stroke="url(#grad)"
                            strokeWidth={strokeWidth}
                            fill="none"
                            strokeDasharray={`${circumference} ${circumference}`}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                            transform={`rotate(-90 ${size / 2} ${size / 2})`}
                        />
                    </Svg>

                    {/* Center Content */}
                    <View style={styles.centerContent}>
                        {isWorking ? (
                            <>
                                <GradientText colors={['#FFB84D', '#FF7A59']} style={styles.mainValue}>
                                    {formatSessionTime(elapsedTime)}
                                </GradientText>
                                <Text style={styles.subLabel}>WORKING</Text>
                            </>
                        ) : (
                            <>
                                <GradientText colors={['#FFB84D', '#FF7A59']} style={styles.mainValue}>
                                    {formatHours(todayTotalHours)}
                                </GradientText>
                                <Text style={styles.subLabel}>HOURS TODAY</Text>
                            </>
                        )}

                    </View>
                </Animated.View>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: Spacing.xl,
        position: 'relative',
        height: 300,
    },
    touchable: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    circleWrapper: {
        width: 280,
        height: 280,
        alignItems: 'center',
        justifyContent: 'center',
        // We can add a subtle shadow or glow behind the ring if needed
    },
    svg: {
        position: 'absolute',
    },
    centerContent: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    mainValue: {
        fontSize: 52,
        fontFamily: 'Inter_900Black',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
        letterSpacing: -2,
    },
    subLabel: {
        fontSize: 14,
        color: '#FF7A59', // warm coral
        letterSpacing: 1.5,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
});
