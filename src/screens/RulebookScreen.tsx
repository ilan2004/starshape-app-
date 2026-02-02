/**
 * RulebookScreen Component
 * Displays company rules and guidelines with admin controls
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { RuleCard } from '../components/RuleCard';
import { RuleFormModal } from '../components/RuleFormModal';
import { GradientHeader } from '../components/GradientHeader';
import { Colors, Typography, Spacing, Shadows, Gradients, BorderRadius } from '../theme/tokens';
import { rulebookService } from '../services/RulebookService';
import { Rule, CreateRuleInput, UpdateRuleInput } from '../types/rulebook';

interface RulebookScreenProps {
  navigation?: any;
}

export const RulebookScreen: React.FC<RulebookScreenProps> = ({ navigation }) => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRule, setSelectedRule] = useState<Rule | undefined>(undefined);
  // Default to true as per user request to allow all users to manage rules
  const [isAdmin] = useState(true);

  // ... (rest of code)

  /**
   * Load rules from service
   */
  const loadRules = useCallback(async () => {
    try {
      const fetchedRules = await rulebookService.getRules();
      setRules(fetchedRules);
    } catch (error) {
      console.error('Error loading rules:', error);
      Alert.alert(
        'Error',
        'Failed to load rules. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /**
   * Load rules when screen is focused (initial and when returning from Add Rule)
   */
  useFocusEffect(
    useCallback(() => {
      loadRules();
    }, [loadRules])
  );

  /**
   * Handle pull-to-refresh
   */
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadRules();
  }, [loadRules]);

  /**
   * Handle create new rule: navigate to Add Rule screen if available, else open modal
   */
  const handleCreateRule = () => {
    if (navigation?.navigate) {
      navigation.navigate('AddRule');
    } else {
      setSelectedRule(undefined);
      setModalVisible(true);
    }
  };

  /**
   * Handle edit rule
   */
  const handleEditRule = (rule: Rule) => {
    setSelectedRule(rule);
    setModalVisible(true);
  };

  /**
   * Handle delete rule
   */
  const handleDeleteRule = (rule: Rule) => {
    Alert.alert(
      'Delete Rule',
      `Are you sure you want to delete "${rule.title}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await rulebookService.deleteRule(rule.id);
              await loadRules();
              Alert.alert('Success', 'Rule deleted successfully');
            } catch (error) {
              Alert.alert(
                'Error',
                error instanceof Error ? error.message : 'Failed to delete rule'
              );
            }
          },
        },
      ]
    );
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (data: CreateRuleInput | UpdateRuleInput) => {
    try {
      if (selectedRule) {
        // Update existing rule
        await rulebookService.updateRule(selectedRule.id, data as UpdateRuleInput);
        Alert.alert('Success', 'Rule updated successfully');
      } else {
        // Create new rule
        await rulebookService.createRule(data as CreateRuleInput);
        Alert.alert('Success', 'Rule created successfully');
      }
      await loadRules();
    } catch (error) {
      throw error; // Let the modal handle the error display
    }
  };

  /**
   * Render empty state
   */
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No Rules Yet</Text>
      <Text style={styles.emptyStateText}>
        {isAdmin
          ? 'Tap the button below to create your first rule'
          : 'Rules will appear here once they are created'}
      </Text>
      {isAdmin && (
        <TouchableOpacity
          style={styles.emptyStateButton}
          onPress={handleCreateRule}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[...Gradients.orangeButton.colors]}
            start={Gradients.orangeButton.start}
            end={Gradients.orangeButton.end}
            style={styles.emptyButtonGradient}
          >
            <Text style={styles.emptyButtonText}>Create First Rule</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );

  /**
   * Render rule item
   */
  /*
   * Render rule item
   */
  const renderRule = ({ item, index }: { item: Rule; index: number }) => (
    <RuleCard
      rule={item}
      showAdminControls={isAdmin}
      onEdit={() => handleEditRule(item)}
      onDelete={() => handleDeleteRule(item)}
      testID={`rule-card-${item.id}`}
      index={index}
    />
  );

  /**
   * Render loading state
   */
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <Text style={styles.loadingText}>Loading rules...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Intensified top light glow */}
      <LinearGradient
        colors={[...Gradients.topLightGlowIntense.colors]}
        start={Gradients.topLightGlowIntense.start}
        end={Gradients.topLightGlowIntense.end}
        style={[styles.topLightGradient, { height: Dimensions.get('window').height * 0.25 }]}
      />
      {/* Center ambient glow was removed as requested */}
      <GradientHeader
        title="Rule Book"
        subtitle="Internal Guidelines & Procedures"
        size="compact"
        showTitle={true}
      />

      {/* Book "Binder" edge effect */}
      <View style={styles.bookContainer}>
        <FlatList
          data={rules}
          renderItem={({ item, index }) => renderRule({ item, index } as any)}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.preamble}>
                This document serves as the official operational manual for Starshape.
                All team members are expected to follow these guidelines.
              </Text>
              <View style={styles.divider} />
            </View>
          }
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.primaryPurple}
              colors={[Colors.primaryPurple]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Floating Action Button for Adding Rules */}
      {isAdmin && (
        <TouchableOpacity
          style={styles.fabContainer}
          onPress={handleCreateRule}
          activeOpacity={0.8}
          testID="add-rule-fab"
        >
          <LinearGradient
            colors={[...Gradients.orangeButton.colors]}
            start={Gradients.orangeButton.start}
            end={Gradients.orangeButton.end}
            style={styles.fab}
          >
            <Text style={styles.fabIcon}>+</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Form modal */}
      <RuleFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
        rule={selectedRule}
        testID="rule-form-modal"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.spaceBackground,
  },
  topLightGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    pointerEvents: 'none',
  },
  bookContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.paper,
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.fontSize.body,
    color: Colors.textSecondary,
  },
  fabContainer: {
    position: 'absolute',
    bottom: Spacing.xl + 80, // Above tab bar (approx 80px)
    right: Spacing.xl,
    ...Shadows.button,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: -2,
  },
  listContent: {
    paddingBottom: 120,
    flexGrow: 1,
  },
  listHeader: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  preamble: {
    fontSize: Typography.fontSize.body,
    fontStyle: 'italic',
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  divider: {
    height: 2,
    backgroundColor: Colors.spaceTextMuted,
    width: 40,
    alignSelf: 'center',
    opacity: 0.2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xxxl,
  },
  emptyStateTitle: {
    fontSize: Typography.fontSize.medium,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.spaceTextBright,
    marginBottom: Spacing.sm,
  },
  emptyStateText: {
    fontSize: Typography.fontSize.body,
    color: Colors.spaceTextMuted,
    textAlign: 'center',
    lineHeight: Typography.fontSize.body * Typography.lineHeight.normal,
    marginBottom: Spacing.xl,
  },
  emptyStateButton: {
    minWidth: 200,
    ...Shadows.button,
  },
  emptyButtonGradient: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.pill,
    alignItems: 'center',
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: Typography.fontSize.body,
  }
});
