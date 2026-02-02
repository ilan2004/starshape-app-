/**
 * Unit tests for RulebookService
 * Tests CRUD operations and authorization for company rules management
 */

import { RulebookService } from '../RulebookService';
import { authService } from '../AuthService';
import { Permission, UserRole } from '../../types/auth';
import { supabase } from '../../config/supabase';

// Mock AuthService
jest.mock('../AuthService', () => ({
  authService: {
    isAuthorized: jest.fn(),
    getCurrentUser: jest.fn(),
  },
}));

// Mock Supabase
jest.mock('../../config/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe('RulebookService', () => {
  let rulebookService: RulebookService;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    rulebookService = new RulebookService();
  });

  describe('getRules', () => {
    it('should successfully fetch all rules', async () => {
      const mockRules = [
        {
          id: 'rule-1',
          title: 'Rule 1',
          content: 'Content 1',
          category: 'Category 1',
          created_by: 'user-1',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
        {
          id: 'rule-2',
          title: 'Rule 2',
          content: 'Content 2',
          category: 'Category 2',
          created_by: 'user-2',
          created_at: '2024-01-02T00:00:00Z',
          updated_at: '2024-01-02T00:00:00Z',
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockRules,
            error: null,
          }),
        }),
      });

      const rules = await rulebookService.getRules();

      expect(rules).toHaveLength(2);
      expect(rules[0]).toEqual({
        id: 'rule-1',
        title: 'Rule 1',
        content: 'Content 1',
        category: 'Category 1',
        createdBy: 'user-1',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-01T00:00:00Z'),
      });
      expect(rules[1]).toEqual({
        id: 'rule-2',
        title: 'Rule 2',
        content: 'Content 2',
        category: 'Category 2',
        createdBy: 'user-2',
        createdAt: new Date('2024-01-02T00:00:00Z'),
        updatedAt: new Date('2024-01-02T00:00:00Z'),
      });

      expect(supabase.from).toHaveBeenCalledWith('rules');
    });

    it('should return empty array when no rules exist', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      });

      const rules = await rulebookService.getRules();

      expect(rules).toEqual([]);
    });

    it('should return empty array when data is null', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      });

      const rules = await rulebookService.getRules();

      expect(rules).toEqual([]);
    });

    it('should throw error when database query fails', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' },
          }),
        }),
      });

      await expect(rulebookService.getRules()).rejects.toThrow(
        'Failed to fetch rules: Database error'
      );
    });
  });

  describe('createRule', () => {
    const mockUser = {
      id: 'user-123',
      email: 'admin@example.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
      createdAt: new Date(),
    };

    it('should successfully create a rule as admin', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const mockCreatedRule = {
        id: 'rule-123',
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
        created_by: 'user-123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      (supabase.from as jest.Mock).mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockCreatedRule,
              error: null,
            }),
          }),
        }),
      });

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
      };

      const rule = await rulebookService.createRule(ruleInput);

      expect(rule).toEqual({
        id: 'rule-123',
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
        createdBy: 'user-123',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-01T00:00:00Z'),
      });

      expect(authService.isAuthorized).toHaveBeenCalledWith(Permission.EDIT_RULEBOOK);
      expect(supabase.from).toHaveBeenCalledWith('rules');
    });

    it('should throw error when user is not authorized', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(false);

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Unauthorized: Only admin users can create rules'
      );
    });

    it('should throw error when no user is authenticated', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(null);

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Unauthorized: No authenticated user'
      );
    });

    it('should throw validation error when title is empty', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: '',
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Title is required'
      );
    });

    it('should throw validation error when content is empty', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: 'New Rule',
        content: '',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Content is required'
      );
    });

    it('should throw validation error when category is empty', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: '',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Category is required'
      );
    });

    it('should throw validation error when title is too long', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: 'A'.repeat(201),
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Title must be 200 characters or less'
      );
    });

    it('should throw validation error when content is too long', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: 'New Rule',
        content: 'A'.repeat(10001),
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Content must be 10000 characters or less'
      );
    });

    it('should throw validation error when category is too long', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'A'.repeat(101),
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Validation error: Category must be 100 characters or less'
      );
    });

    it('should throw error when database insert fails', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      (supabase.from as jest.Mock).mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Insert failed' },
            }),
          }),
        }),
      });

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Failed to create rule: Insert failed'
      );
    });

    it('should throw error when no data is returned after insert', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);
      (authService.getCurrentUser as jest.Mock).mockReturnValue(mockUser);

      (supabase.from as jest.Mock).mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: null,
            }),
          }),
        }),
      });

      const ruleInput = {
        title: 'New Rule',
        content: 'Rule content',
        category: 'General',
      };

      await expect(rulebookService.createRule(ruleInput)).rejects.toThrow(
        'Failed to create rule: No data returned'
      );
    });
  });

  describe('updateRule', () => {
    const mockUser = {
      id: 'user-123',
      email: 'admin@example.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
      createdAt: new Date(),
    };

    it('should successfully update a rule as admin', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const mockUpdatedRule = {
        id: 'rule-123',
        title: 'Updated Rule',
        content: 'Updated content',
        category: 'Updated Category',
        created_by: 'user-123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      };

      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockUpdatedRule,
                error: null,
              }),
            }),
          }),
        }),
      });

      const updates = {
        title: 'Updated Rule',
        content: 'Updated content',
        category: 'Updated Category',
      };

      const rule = await rulebookService.updateRule('rule-123', updates);

      expect(rule).toEqual({
        id: 'rule-123',
        title: 'Updated Rule',
        content: 'Updated content',
        category: 'Updated Category',
        createdBy: 'user-123',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-02T00:00:00Z'),
      });

      expect(authService.isAuthorized).toHaveBeenCalledWith(Permission.EDIT_RULEBOOK);
    });

    it('should successfully update only title', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const mockUpdatedRule = {
        id: 'rule-123',
        title: 'Updated Title',
        content: 'Original content',
        category: 'Original Category',
        created_by: 'user-123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      };

      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockUpdatedRule,
                error: null,
              }),
            }),
          }),
        }),
      });

      const updates = {
        title: 'Updated Title',
      };

      const rule = await rulebookService.updateRule('rule-123', updates);

      expect(rule.title).toBe('Updated Title');
    });

    it('should throw error when user is not authorized', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(false);

      const updates = {
        title: 'Updated Rule',
      };

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'Unauthorized: Only admin users can update rules'
      );
    });

    it('should throw error when no fields to update', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const updates = {};

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'No fields to update'
      );
    });

    it('should throw validation error when title is empty string', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const updates = {
        title: '   ',
      };

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'Validation error: Title cannot be empty'
      );
    });

    it('should throw validation error when content is empty string', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const updates = {
        content: '   ',
      };

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'Validation error: Content cannot be empty'
      );
    });

    it('should throw validation error when category is empty string', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      const updates = {
        category: '   ',
      };

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'Validation error: Category cannot be empty'
      );
    });

    it('should throw error when rule not found', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: null,
              }),
            }),
          }),
        }),
      });

      const updates = {
        title: 'Updated Rule',
      };

      await expect(rulebookService.updateRule('nonexistent-id', updates)).rejects.toThrow(
        'Rule not found'
      );
    });

    it('should throw error when database update fails', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      (supabase.from as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Update failed' },
              }),
            }),
          }),
        }),
      });

      const updates = {
        title: 'Updated Rule',
      };

      await expect(rulebookService.updateRule('rule-123', updates)).rejects.toThrow(
        'Failed to update rule: Update failed'
      );
    });
  });

  describe('deleteRule', () => {
    it('should successfully delete a rule as admin', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      (supabase.from as jest.Mock).mockReturnValue({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null,
          }),
        }),
      });

      await rulebookService.deleteRule('rule-123');

      expect(authService.isAuthorized).toHaveBeenCalledWith(Permission.EDIT_RULEBOOK);
      expect(supabase.from).toHaveBeenCalledWith('rules');
    });

    it('should throw error when user is not authorized', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(false);

      await expect(rulebookService.deleteRule('rule-123')).rejects.toThrow(
        'Unauthorized: Only admin users can delete rules'
      );
    });

    it('should throw error when database delete fails', async () => {
      (authService.isAuthorized as jest.Mock).mockReturnValue(true);

      (supabase.from as jest.Mock).mockReturnValue({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: { message: 'Delete failed' },
          }),
        }),
      });

      await expect(rulebookService.deleteRule('rule-123')).rejects.toThrow(
        'Failed to delete rule: Delete failed'
      );
    });
  });
});
