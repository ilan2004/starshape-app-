import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Spacing, Typography } from '../constants/theme';

type SectionHeaderProps = {
  title: string;
  style?: ViewStyle;
  testID?: string;
};

/**
 * SectionHeader
 * Centered label with subtle divider lines (reference-inspired).
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, style, testID }) => {
  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.line} />
      <Text style={styles.title}>{title}</Text>
      <View style={styles.line} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.spaceBorder,
  },
  title: {
    fontSize: Typography.fontSize.caption,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextMuted,
  },
});

