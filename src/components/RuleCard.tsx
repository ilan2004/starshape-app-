/**
 * RuleEntry Component (formerly RuleCard)
 * Displays a single rule with a "book entry" aesthetic
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Colors, Typography, Spacing, Shadows } from '../theme/tokens';
import { Rule } from '../types/rulebook';

interface RuleCardProps {
  rule: Rule;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showAdminControls?: boolean;
  testID?: string;
  index?: number;
}

export const RuleCard: React.FC<RuleCardProps> = ({
  rule,
  onPress,
  onEdit,
  onDelete,
  showAdminControls = false,
  testID,
  index = 0,
}) => {
  // Format the rule number (e.g. 01, 02)
  const ruleNumber = (index + 1).toString().padStart(2, '0');

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.9}
      testID={testID}
    >
      <View style={styles.cardBackground}>
        <View style={styles.entryContent}>
          <View style={styles.headerRow}>
            <View style={styles.stampContainer}>
              <Text style={styles.ruleNumber}>[ RULE {ruleNumber} ]</Text>
            </View>
            <View style={styles.categoryTag}>
              <Text style={styles.categoryText}>{rule.category}</Text>
            </View>
          </View>

          <Text style={styles.title}>{rule.title}</Text>

          <Text style={styles.content}>
            {rule.content}
          </Text>

          <View style={styles.footer}>
            <Text style={styles.metaText}>Updated {new Date(rule.updatedAt).toLocaleDateString()}</Text>

            {showAdminControls && (
              <View style={styles.controls}>
                <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} onPress={onEdit} style={styles.iconButton}>
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <Text style={styles.divider}>•</Text>
                <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} onPress={onDelete} style={styles.iconButton}>
                  <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Divider Line */}
          <View style={styles.separatorContainer}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorSymbol}>✦</Text>
            <View style={styles.separatorLine} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: 'transparent',
  },
  cardBackground: {
    borderRadius: 2, // Slightly rounded for paper
    overflow: 'hidden',
    ...Shadows.card,
    elevation: 4, // Higher elevation for "floating" feel
    backgroundColor: '#FAF9F6', // Off-white/paper color
  },
  entryContent: {
    padding: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  stampContainer: {
    borderWidth: 1.5,
    borderColor: Colors.spaceAccentOrange,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderStyle: 'dashed', // Stamped look
    transform: [{ rotate: '-1deg' }], // Slight imperfection
  },
  ruleNumber: {
    fontSize: 12, // Monospace-ish size
    fontFamily: 'Courier', // Fallback to system monospace
    fontWeight: 'bold',
    color: Colors.spaceAccentOrange,
    letterSpacing: 1,
  },
  categoryTag: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.spaceBorder,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.spaceTextMuted,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: Typography.fontSize.medium,
    fontFamily: Typography.fontFamily.serifBold,
    color: '#2D2D2D', // Stronger contrast for ink look
    marginBottom: Spacing.md,
    letterSpacing: 0.1,
  },
  content: {
    fontSize: Typography.fontSize.body,
    fontFamily: Typography.fontFamily.serif,
    color: '#333333', // Dark grey ink
    lineHeight: 26,
    marginBottom: Spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  metaText: {
    fontSize: Typography.fontSize.caption,
    color: Colors.spaceTextMuted,
    fontStyle: 'italic',
    fontFamily: Typography.fontFamily.serifItalic,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconButton: {
    padding: Spacing.xs,
  },
  actionText: {
    fontSize: Typography.fontSize.caption,
    fontWeight: '600',
    color: Colors.primaryBlue,
  },
  deleteText: {
    color: Colors.error,
  },
  divider: {
    color: Colors.spaceTextMuted,
    fontSize: 10,
  },
  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  separatorLine: {
    height: 1,
    backgroundColor: Colors.spaceTextMuted,
    width: 60,
  },
  separatorSymbol: {
    marginHorizontal: Spacing.sm,
    color: Colors.spaceAccentOrange,
    fontSize: 12,
  },
});
