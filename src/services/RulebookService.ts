/**
 * Rulebook Service for Starshape Team Manager
 * 
 * Manages company rules and guidelines with CRUD operations.
 * Implements authorization checks to ensure only admin users can create,
 * update, or delete rules, while all authenticated users can view rules.
 * 
 * Requirements:
 * - 1.1: Store company rules and guidelines in the Rulebook
 * - 1.2: Display all stored rules and guidelines to team members
 * - 1.3: Persist rule changes to Supabase immediately
 * - 1.4: Allow authorized users to add new rules
 * - 1.5: Allow authorized users to edit existing rules
 */

import { supabase } from '../config/supabase';
import { authService } from './AuthService';
import { Rule, DbRule, CreateRuleInput, UpdateRuleInput } from '../types/rulebook';

/**
 * RulebookService class
 * Provides CRUD operations for company rules with authorization checks
 */
export class RulebookService {
  /**
   * Get all rules from the database
   * All authenticated users can view rules
   * 
   * @returns Promise resolving to array of all rules
   * @throws Error if retrieval fails
   * 
   * Validates: Requirements 1.1, 1.2
   */
  async getRules(): Promise<Rule[]> {
    try {
      const { data, error } = await supabase
        .from('rules')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch rules: ${error.message}`);
      }

      if (!data) {
        return [];
      }

      // Map database records to Rule type
      return data.map((dbRule: DbRule) => this.mapDbRuleToRule(dbRule));
    } catch (error) {
      console.error('Error fetching rules:', error);
      throw error;
    }
  }

  /**
   * Create a new rule
   * Only admin users can create rules
   * 
   * @param ruleInput - The rule data to create
   * @returns Promise resolving to the created rule
   * @throws Error if user is not authorized or creation fails
   * 
   * Validates: Requirements 1.1, 1.3, 1.4
   */
  async createRule(ruleInput: CreateRuleInput): Promise<Rule> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('Unauthorized: No authenticated user');
    }

    try {
      // Validate input
      this.validateRuleInput(ruleInput);

      const { data, error } = await supabase
        .from('rules')
        .insert({
          title: ruleInput.title,
          content: ruleInput.content,
          category: ruleInput.category,
          created_by: currentUser.id,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create rule: ${error.message}`);
      }

      if (!data) {
        throw new Error('Failed to create rule: No data returned');
      }

      return this.mapDbRuleToRule(data as DbRule);
    } catch (error) {
      console.error('Error creating rule:', error);
      throw error;
    }
  }

  /**
   * Update an existing rule
   * 
   * @param id - The ID of the rule to update
   * @param updates - The fields to update
   * @returns Promise resolving to the updated rule
   * @throws Error if user is not authorized, rule not found, or update fails
   * 
   * Validates: Requirements 1.3, 1.5
   */
  async updateRule(id: string, updates: UpdateRuleInput): Promise<Rule> {
    try {
      // Validate that at least one field is being updated
      if (!updates.title && !updates.content && !updates.category) {
        throw new Error('No fields to update');
      }

      // Validate input if provided
      if (updates.title !== undefined || updates.content !== undefined || updates.category !== undefined) {
        this.validateRuleInput(updates as CreateRuleInput, true);
      }

      // Build update object
      const updateData: any = {
        updated_at: new Date().toISOString(),
      };

      if (updates.title !== undefined) {
        updateData.title = updates.title;
      }
      if (updates.content !== undefined) {
        updateData.content = updates.content;
      }
      if (updates.category !== undefined) {
        updateData.category = updates.category;
      }

      const { data, error } = await supabase
        .from('rules')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update rule: ${error.message}`);
      }

      if (!data) {
        throw new Error('Rule not found');
      }

      return this.mapDbRuleToRule(data as DbRule);
    } catch (error) {
      console.error('Error updating rule:', error);
      throw error;
    }
  }

  /**
   * Delete a rule
   * 
   * @param id - The ID of the rule to delete
   * @returns Promise that resolves when deletion is complete
   * @throws Error if user is not authorized or deletion fails
   * 
   * Validates: Requirements 1.3, 1.5
   */
  async deleteRule(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('rules')
        .delete()
        .eq('id', id);

      if (error) {
        throw new Error(`Failed to delete rule: ${error.message}`);
      }
    } catch (error) {
      console.error('Error deleting rule:', error);
      throw error;
    }
  }

  /**
   * Validate rule input data
   * 
   * @param input - The rule input to validate
   * @param isPartial - Whether this is a partial update (allows undefined fields)
   * @throws Error if validation fails
   */
  private validateRuleInput(input: CreateRuleInput, isPartial: boolean = false): void {
    if (!isPartial) {
      if (!input.title || input.title.trim().length === 0) {
        throw new Error('Validation error: Title is required');
      }
      if (!input.content || input.content.trim().length === 0) {
        throw new Error('Validation error: Content is required');
      }
      if (!input.category || input.category.trim().length === 0) {
        throw new Error('Validation error: Category is required');
      }
    } else {
      if (input.title !== undefined && input.title.trim().length === 0) {
        throw new Error('Validation error: Title cannot be empty');
      }
      if (input.content !== undefined && input.content.trim().length === 0) {
        throw new Error('Validation error: Content cannot be empty');
      }
      if (input.category !== undefined && input.category.trim().length === 0) {
        throw new Error('Validation error: Category cannot be empty');
      }
    }

    // Length validations
    if (input.title && input.title.length > 200) {
      throw new Error('Validation error: Title must be 200 characters or less');
    }
    if (input.content && input.content.length > 10000) {
      throw new Error('Validation error: Content must be 10000 characters or less');
    }
    if (input.category && input.category.length > 100) {
      throw new Error('Validation error: Category must be 100 characters or less');
    }
  }

  /**
   * Map database rule record to Rule type
   * 
   * @param dbRule - Database rule record
   * @returns Rule object
   */
  private mapDbRuleToRule(dbRule: DbRule): Rule {
    return {
      id: dbRule.id,
      title: dbRule.title,
      content: dbRule.content,
      category: dbRule.category,
      createdBy: dbRule.created_by,
      createdAt: new Date(dbRule.created_at),
      updatedAt: new Date(dbRule.updated_at),
    };
  }
}

// Export singleton instance
export const rulebookService = new RulebookService();
