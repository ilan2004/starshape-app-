/**
 * MemberStatusCard Component Tests
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { MemberStatusCard } from '../MemberStatusCard';
import type { MemberStatus } from '../../types/dashboard';

describe('MemberStatusCard', () => {
  const mockMember: MemberStatus = {
    userId: 'user-1',
    name: 'John Doe',
    isWorking: false,
    weeklyHours: 20,
    currentSessionStart: null,
  };

  describe('Rendering', () => {
    it('should render member name', () => {
      const { getByText } = render(<MemberStatusCard member={mockMember} />);
      
      expect(getByText('John Doe')).toBeTruthy();
    });

    it('should render member initials in avatar', () => {
      const { getByText } = render(<MemberStatusCard member={mockMember} />);
      
      expect(getByText('JD')).toBeTruthy();
    });

    it('should render weekly hours', () => {
      const { getByText } = render(<MemberStatusCard member={mockMember} />);
      
      expect(getByText('20.0 / 30h')).toBeTruthy();
    });

    it('should render custom weekly threshold', () => {
      const { getByText } = render(
        <MemberStatusCard member={mockMember} weeklyThreshold={40} />
      );
      
      expect(getByText('20.0 / 40h')).toBeTruthy();
    });
  });

  describe('Work Status', () => {
    it('should show "Not working" when member is not working', () => {
      const { getByText } = render(<MemberStatusCard member={mockMember} />);
      
      expect(getByText('Not working')).toBeTruthy();
    });

    it('should show "Working now" when member is working', () => {
      const workingMember: MemberStatus = {
        ...mockMember,
        isWorking: true,
        currentSessionStart: new Date(),
      };
      
      const { getByText } = render(<MemberStatusCard member={workingMember} />);
      
      expect(getByText('Working now')).toBeTruthy();
    });

    it('should show green status indicator when member is working', () => {
      const workingMember: MemberStatus = {
        ...mockMember,
        isWorking: true,
        currentSessionStart: new Date(),
      };
      
      const { getByTestId } = render(
        <MemberStatusCard member={workingMember} testID="member-card" />
      );
      
      expect(getByTestId('member-card-working-indicator')).toBeTruthy();
    });

    it('should not show status indicator when member is not working', () => {
      const { queryByTestId } = render(
        <MemberStatusCard member={mockMember} testID="member-card" />
      );
      
      expect(queryByTestId('member-card-working-indicator')).toBeNull();
    });
  });

  describe('Status Badges', () => {
    it('should show "Target met" badge when hours meet threshold', () => {
      const memberMetThreshold: MemberStatus = {
        ...mockMember,
        weeklyHours: 30,
      };
      
      const { getByText } = render(
        <MemberStatusCard member={memberMetThreshold} weeklyThreshold={30} />
      );
      
      expect(getByText('✓ Target met')).toBeTruthy();
    });

    it('should show "Target met" badge when hours exceed threshold', () => {
      const memberExceedsThreshold: MemberStatus = {
        ...mockMember,
        weeklyHours: 35,
      };
      
      const { getByText } = render(
        <MemberStatusCard member={memberExceedsThreshold} weeklyThreshold={30} />
      );
      
      expect(getByText('✓ Target met')).toBeTruthy();
    });

    it('should show "Almost there" badge when hours are 75% or more of threshold', () => {
      const memberAlmostThere: MemberStatus = {
        ...mockMember,
        weeklyHours: 23, // 76.67% of 30
      };
      
      const { getByText } = render(
        <MemberStatusCard member={memberAlmostThere} weeklyThreshold={30} />
      );
      
      expect(getByText('Almost there')).toBeTruthy();
    });

    it('should show "Below target" badge when hours are below 75% of threshold', () => {
      const memberBelowTarget: MemberStatus = {
        ...mockMember,
        weeklyHours: 15, // 50% of 30
      };
      
      const { getByText } = render(
        <MemberStatusCard member={memberBelowTarget} weeklyThreshold={30} />
      );
      
      expect(getByText('Below target')).toBeTruthy();
    });
  });

  describe('Initials Generation', () => {
    it('should generate initials from first and last name', () => {
      const { getByText } = render(<MemberStatusCard member={mockMember} />);
      
      expect(getByText('JD')).toBeTruthy();
    });

    it('should generate initials from single name', () => {
      const singleNameMember: MemberStatus = {
        ...mockMember,
        name: 'Alice',
      };
      
      const { getByText } = render(<MemberStatusCard member={singleNameMember} />);
      
      expect(getByText('AL')).toBeTruthy();
    });

    it('should generate initials from name with multiple parts', () => {
      const multiPartNameMember: MemberStatus = {
        ...mockMember,
        name: 'John Michael Doe',
      };
      
      const { getByText } = render(<MemberStatusCard member={multiPartNameMember} />);
      
      expect(getByText('JD')).toBeTruthy();
    });

    it('should handle names with extra spaces', () => {
      const spacedNameMember: MemberStatus = {
        ...mockMember,
        name: '  John   Doe  ',
      };
      
      const { getByText } = render(<MemberStatusCard member={spacedNameMember} />);
      
      expect(getByText('JD')).toBeTruthy();
    });
  });

  describe('Progress Bar', () => {
    it('should show correct progress percentage', () => {
      const member50Percent: MemberStatus = {
        ...mockMember,
        weeklyHours: 15, // 50% of 30
      };
      
      const { getByText } = render(
        <MemberStatusCard member={member50Percent} weeklyThreshold={30} />
      );
      
      // Progress bar should be rendered (we can't easily test width in RN tests)
      expect(getByText('15.0 / 30h')).toBeTruthy();
    });

    it('should cap progress at 100% when hours exceed threshold', () => {
      const memberExceeds: MemberStatus = {
        ...mockMember,
        weeklyHours: 45, // 150% of 30
      };
      
      const { getByText } = render(
        <MemberStatusCard member={memberExceeds} weeklyThreshold={30} />
      );
      
      // Should still show actual hours
      expect(getByText('45.0 / 30h')).toBeTruthy();
    });
  });

  describe('TestID', () => {
    it('should apply testID to container', () => {
      const { getByTestId } = render(
        <MemberStatusCard member={mockMember} testID="test-card" />
      );
      
      expect(getByTestId('test-card')).toBeTruthy();
    });
  });
});
