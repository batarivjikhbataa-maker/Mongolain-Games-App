import type { User } from '@supabase/supabase-js';
import type { AccessRole, UserRole } from '../types/loreverse';

export interface RolePermissions {
  role: AccessRole;
  canAccessAdminDashboard: boolean;
  canUseAdminAi: boolean;
  canManageRolesAndSettings: boolean;
  canManageUsersAndRestrictions: boolean;
  canReviewContentAndBuilds: boolean;
  canModerateListingsAndAccounts: boolean;
  canModerateRequestsAndReports: boolean;
  canViewPrivateContactInfo: boolean;
  canCreateMarketplaceContent: boolean;
}

export const STAFF_ROLES: readonly AccessRole[] = ['owner', 'admin', 'editor', 'moderator'];

export function isStaffAccessRole(role: AccessRole): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

export function resolveEffectiveRole(
  authUser: User | null,
  previewRole: UserRole,
  isSupabaseLive: boolean,
  serverStaffRole: AccessRole | null = null,
): AccessRole {
  // Live mode always trusts the authenticated database staff roster, never UI preview state.
  if (isSupabaseLive) {
    if (!authUser) return 'guest';
    return serverStaffRole && isStaffAccessRole(serverStaffRole) ? serverStaffRole : 'user';
  }

  // In standalone UI / prototype preview mode, derive AccessRole from previewRole + auth presence
  if (previewRole === 'owner') return 'owner';
  if (previewRole === 'admin') return 'admin';
  if (previewRole === 'editor') return 'editor';
  if (previewRole === 'moderator') return 'moderator';
  return authUser ? 'user' : 'guest';
}

export function getRolePermissions(role: AccessRole): RolePermissions {
  switch (role) {
    case 'owner':
      return {
        role,
        canAccessAdminDashboard: true,
        canUseAdminAi: true,
        canManageRolesAndSettings: true,
        canManageUsersAndRestrictions: true,
        canReviewContentAndBuilds: true,
        canModerateListingsAndAccounts: true,
        canModerateRequestsAndReports: true,
        canViewPrivateContactInfo: true,
        canCreateMarketplaceContent: true,
      };
    case 'admin':
      return {
        role,
        canAccessAdminDashboard: true,
        canUseAdminAi: true,
        canManageRolesAndSettings: true,
        canManageUsersAndRestrictions: true,
        canReviewContentAndBuilds: true,
        canModerateListingsAndAccounts: true,
        canModerateRequestsAndReports: true,
        canViewPrivateContactInfo: true,
        canCreateMarketplaceContent: true,
      };
    case 'editor':
      return {
        role,
        canAccessAdminDashboard: true,
        canUseAdminAi: true,
        canManageRolesAndSettings: false,
        canManageUsersAndRestrictions: false,
        canReviewContentAndBuilds: true,
        canModerateListingsAndAccounts: true,
        canModerateRequestsAndReports: false,
        canViewPrivateContactInfo: false,
        canCreateMarketplaceContent: true,
      };
    case 'moderator':
      return {
        role,
        canAccessAdminDashboard: true,
        canUseAdminAi: true,
        canManageRolesAndSettings: false,
        canManageUsersAndRestrictions: true,
        canReviewContentAndBuilds: true,
        canModerateListingsAndAccounts: true,
        canModerateRequestsAndReports: true,
        canViewPrivateContactInfo: true,
        canCreateMarketplaceContent: true,
      };
    case 'user':
      return {
        role,
        canAccessAdminDashboard: false,
        canUseAdminAi: false,
        canManageRolesAndSettings: false,
        canManageUsersAndRestrictions: false,
        canReviewContentAndBuilds: false,
        canModerateListingsAndAccounts: false,
        canModerateRequestsAndReports: false,
        canViewPrivateContactInfo: false,
        canCreateMarketplaceContent: true,
      };
    case 'guest':
    default:
      return {
        role: 'guest',
        canAccessAdminDashboard: false,
        canUseAdminAi: false,
        canManageRolesAndSettings: false,
        canManageUsersAndRestrictions: false,
        canReviewContentAndBuilds: false,
        canModerateListingsAndAccounts: false,
        canModerateRequestsAndReports: false,
        canViewPrivateContactInfo: false,
        canCreateMarketplaceContent: false,
      };
  }
}
