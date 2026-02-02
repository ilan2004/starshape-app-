import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/theme';

export type DayStepperItem = {
  key: string;
  label: string;
  testID?: string;
};

type DayStepperProps = {
  items: DayStepperItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
  style?: ViewStyle;
  scrollEnabled?: boolean;
  testID?: string;
};

/**
 * DayStepper
 * A pill-based segmented selector inspired by the reference day pills.
 * (Used for days/steps/tabs depending on the screen.)
 */
export const DayStepper: React.FC<DayStepperProps> = ({
  items,
  selectedKey,
  onSelect,
  style,
  scrollEnabled = true,
  testID,
}) => {
  const content = (
    <View style={styles.row}>
      {items.map((item) => {
        const active = item.key === selectedKey;
        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => onSelect(item.key)}
            activeOpacity={0.85}
            style={[styles.pill, active ? styles.pillActive : styles.pillInactive]}
            testID={item.testID}
          >
            <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  if (!scrollEnabled) {
    return (
      <View style={[styles.container, style]} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.container, style]}
      testID={testID}
    >
      {content}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  pill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: 'rgba(255, 122, 89, 0.14)',
    borderColor: 'rgba(255, 122, 89, 0.18)',
  },
  pillInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderColor: 'rgba(17, 24, 39, 0.10)',
  },
  label: {
    fontSize: Typography.fontSize.body,
    fontWeight: Typography.fontWeight.semibold,
  },
  labelActive: {
    color: Colors.primaryPurple,
  },
  labelInactive: {
    color: Colors.textSecondary,
  },
});

