import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors, BorderRadius, Spacing, Shadows } from '@/constants/theme';

interface TabButtonProps {
  route: any;
  isFocused: boolean;
  options: any;
  onPress: () => void;
  onLongPress: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({
  route,
  isFocused,
  options,
  onPress,
  onLongPress,
}) => {
  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0.9)).current;
  const opacityAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: isFocused ? 1 : 0.9,
        useNativeDriver: true,
        friction: 8,
        tension: 100,
      }),
      Animated.timing(opacityAnim, {
        toValue: isFocused ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isFocused]);

  const label =
    options.tabBarLabel !== undefined
      ? options.tabBarLabel
      : options.title !== undefined
        ? options.title
        : route.name;

  const color = isFocused ? '#000000' : '#9CA3AF';

  const icon =
    options.tabBarIcon &&
    options.tabBarIcon({
      focused: isFocused,
      color: isFocused ? '#000000' : color,
      size: isFocused ? 26 : 24,
    });

  return (
    <TouchableOpacity
      key={route.key}
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel}
      testID={options.tabBarTestID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabButton}
      activeOpacity={0.9}
    >
      <Animated.View
        style={[
          styles.itemPill,
          isFocused && styles.itemPillFocused,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {icon}
        {isFocused && (
          <Animated.Text
            style={[
              styles.label,
              styles.labelFocused,
              {
                opacity: opacityAnim,
              },
            ]}
          >
            {label as string}
          </Animated.Text>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.inner}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const { options } = descriptors[route.key];

          const onPress = () => {
            // Haptic feedback
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabButton
              key={route.key}
              route={route}
              isFocused={isFocused}
              options={options}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'box-none',
  },
  inner: {
    marginHorizontal: 16,
    borderRadius: 100,
    height: 64,
    // Orbit-inspired, translucent dark pill sitting above the space background
    backgroundColor: Colors.spaceCard,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: '#FFB84D',
    ...Shadows.floatingBar,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  itemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
    gap: Spacing.sm,
    minHeight: 44,
  },
  itemPillFocused: {
    // Orange gradient background for active tab
    backgroundColor: '#FFB84D',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minWidth: 120,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  labelFocused: {
    color: '#000000',
  },
  labelDimmed: {
    color: Colors.spaceTextMuted,
  },
  timeTabContainer: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  timeCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.spaceCard,
  },
  timeCircleFocused: {
    shadowColor: '#0B1020',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
});

