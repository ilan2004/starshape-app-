/**
 * Rulebook types for Starshape Team Manager
 * Defines types for company rules and guidelines management
 */

/**
 * Rule interface
 * Represents a company rule or guideline
 */
export interface Rule {
  id: string;
  title: string;
  content: string;
  category: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Database rule record
 * Represents the rule record as stored in Supabase
 */
export interface DbRule {
  id: string;
  title: string;
  content: string;
  category: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

/**
 * Input for creating a new rule
 */
export interface CreateRuleInput {
  title: string;
  content: string;
  category: string;
}

/**
 * Input for updating an existing rule
 */
export interface UpdateRuleInput {
  title?: string;
  content?: string;
  category?: string;
}
