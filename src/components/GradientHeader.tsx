import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Gradients, Spacing, Typography } from '../constants/theme';

type GradientHeaderProps = {
  title: string;
  subtitle?: string;
  rightAccessory?: React.ReactNode;
  children?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
  /**
   * Visual variant.
   * - "default": light header on light background (login, forms).
   * - "space": orbit-inspired header on dark space background.
   */
  variant?: 'default' | 'space';
  /**
   * Controls vertical density.
   * - "default": spacious hero-style header.
   * - "compact": reduced height, less padding for content-heavy screens.
   */
  size?: 'default' | 'compact';
  /**
   * Whether to render the large title text.
   * Useful when the tab label already acts as the page title.
   */
  showTitle?: boolean;
  /**
   * Whether to force the "Starshape" hero font style (large, gradient, Inter Black).
   */
  isHeroTitle?: boolean;
};

/**
 * GradientHeader
 * A soft glow gradient header inspired by the reference screenshot.
 * Uses a light "halo" gradient, with content sitting above it.
 */
export const GradientHeader: React.FC<GradientHeaderProps> = ({
  title,
  subtitle,
  rightAccessory,
  children,
  style,
  testID,
  variant = 'space',
  size = 'default',

  showTitle = true,
  isHeroTitle = false,
}) => {
  // In unit tests, screens may render without a SafeAreaProvider.
  // Fall back to zero insets to keep tests and SSR-like environments stable.
  let insets = { top: 0, bottom: 0, left: 0, right: 0 };
  try {
    insets = useSafeAreaInsets();
  } catch {
    // noop
  }

  const isSpace = variant === 'space';
  const paddingTop = insets.top + (size === 'compact' ? Spacing.sm : Spacing.lg);
  const shouldShowGlow = !(isSpace && size === 'compact');

  const containerStyle = [
    styles.container,
    isSpace && size === 'compact' && styles.containerBlend,
    style,
  ];

  return (
    <View style={containerStyle} testID={testID}>
      {shouldShowGlow && (
        <LinearGradient
          colors={
            isSpace ? [...Gradients.spaceHeader.colors] : [...Gradients.headerGlow.colors]
          }
          start={isSpace ? Gradients.spaceHeader.start : Gradients.headerGlow.start}
          end={isSpace ? Gradients.spaceHeader.end : Gradients.headerGlow.end}
          style={[styles.glow, size === 'compact' && styles.glowCompact]}
        />
      )}

      <View
        style={[
          styles.content,
          size === 'compact' && styles.contentCompact,
          { paddingTop },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.textBlock}>
            {showTitle ? (
              <>
                <Text
                  style={[styles.title, isSpace && styles.titleSpace]}
                  numberOfLines={2}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    style={[styles.subtitle, isSpace && styles.subtitleSpace]}
                    numberOfLines={2}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </>
            ) : subtitle ? (
              subtitle === 'Starshape' || isHeroTitle ? (
                <MaskedView
                  maskElement={
                    <Text
                      style={[
                        styles.subtitle,
                        styles.subtitleOnly,
                        styles.starshapeTitle,
                      ]}
                      numberOfLines={2}
                    >
                      {subtitle}
                    </Text>
                  }
                >
                  <LinearGradient
                    colors={['#FFB84D', '#FF7A59']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.gradientFill}
                  >
                    <Text
                      style={[
                        styles.subtitle,
                        styles.subtitleOnly,
                        styles.starshapeTitle,
                        styles.transparent,
                      ]}
                      numberOfLines={2}
                    >
                      {subtitle}
                    </Text>
                  </LinearGradient>
                </MaskedView>
              ) : (
                <Text
                  style={[
                    styles.subtitle,
                    styles.subtitleOnly,
                    isSpace && styles.subtitleSpace,
                  ]}
                  numberOfLines={2}
                >
                  {subtitle}
                </Text>
              )
            ) : null}
          </View>
          {rightAccessory ? <View style={styles.right}>{rightAccessory}</View> : null}
        </View>

        {children ? <View style={styles.children}>{children}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.spaceBackground,
  },
  /** Transparent so top light gradient shows through; navbar blends with page */
  containerBlend: {
    backgroundColor: 'transparent',
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  glowCompact: {
    height: 160,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  contentCompact: {
    paddingBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: Typography.fontSize.headingL,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  titleSpace: {
    color: Colors.spaceTextBright,
  },
  subtitle: {
    marginTop: Spacing.xs,
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
    fontWeight: Typography.fontWeight.semibold,
  },
  subtitleOnly: {
    fontSize: Typography.fontSize.small,
    fontWeight: Typography.fontWeight.semibold,
  },
  subtitleSpace: {
    color: Colors.spaceTextBright,
  },
  starshapeTitle: {
    fontSize: 42,
    fontFamily: 'Inter_900Black',
    fontWeight: '900',
    letterSpacing: -2,
    marginTop: 0,
  },
  gradientFill: {
    flex: 1,
  },
  transparent: {
    opacity: 0,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  children: {
    marginTop: Spacing.lg,
  },
});

