
import {
  Injectable,
  signal
} from '@angular/core';

import { Permission } from '../models/permission';
import { User } from '../models/user';
import { RoleService } from './role.service';

type UserPermission = Permission | string;

@Injectable({
  providedIn: 'root'
})
export class PermissionService {

  private readonly currentRole = signal<string | null>(null);

  private readonly currentUserPermissions =
    signal<UserPermission[]>([]);

  constructor(
    private readonly roleService: RoleService
  ) {}

  // =========================================================
  // PERMISSION CODE MAPPING
  // =========================================================

  private normalizePermissionCode(code: string): string {

    const aliases: Record<string, string> = {

      'dashboard.view': 'accounts.dashboard_view',

      'users.view': 'accounts.users_view',
      'users.create': 'accounts.users_add',
      'users.edit': 'accounts.users_change',
      'users.delete': 'accounts.users_delete',
      'users.assign-role': 'accounts.users_assign_role',
      'users.change-status': 'accounts.users_change',

      'roles.view': 'accounts.roles_view',
      'roles.create': 'accounts.roles_add',
      'roles.edit': 'accounts.roles_change',
      'roles.delete': 'accounts.roles_delete',
      'roles.assign-permissions': 'accounts.roles_assign_permissions',

      'administration.view': 'accounts.administration_view',
      'settings.view': 'accounts.settings_view',
      'settings.edit': 'accounts.settings_change',
      'audit.view': 'accounts.audit_logs_view',

      'storage.view': 'accounts.storage_view',
      'inventory.view': 'accounts.inventory_view',
      'inventory.manage': 'accounts.inventory_manage',
      'stock-levels.view': 'accounts.stock_levels_view',
      'stock-taking.manage': 'accounts.stock_taking_manage',
      'bin-card.view': 'accounts.bin_card_view',
      'pricing.manage': 'accounts.pricing_manage',

      'customers.view': 'accounts.customers_view',
      'customers.create': 'accounts.customers_add',
      'customers.edit': 'accounts.customers_change',

      'billing.view': 'accounts.billing_view',
      'billing.create': 'accounts.billing_create',
      'billing.approve': 'accounts.billing_approve',
      'billing.send-cashier': 'accounts.billing_send_cashier',
      'billing.dispense': 'accounts.billing_dispense',

      'sales.view': 'accounts.sales_view',
      'sales.create': 'accounts.sales_create',
      'sales.refund': 'accounts.sales_refund',

      'reports.view': 'accounts.reports_view',
      'reports.export': 'accounts.reports_export'
    };

    const normalizedCode = code.trim();

    return aliases[normalizedCode] ?? normalizedCode;
  }

  // =========================================================
  // CURRENT ROLE
  // =========================================================

  getCurrentRole(): string | null {
    return this.currentRole();
  }

  setCurrentRole(role: string): void {
    this.currentRole.set(role);
  }

  // =========================================================
  // CURRENT USER PERMISSIONS
  // =========================================================

  setCurrentUserPermissions(
    permissions: UserPermission[]
  ): void {

    this.currentUserPermissions.set([
      ...permissions
    ]);
  }

  getCurrentUserPermissions(): UserPermission[] {
    return this.currentUserPermissions();
  }

  clearCurrentUser(): void {

    this.currentRole.set(null);

    this.currentUserPermissions.set([]);
  }

  // =========================================================
  // CHECK CURRENT USER PERMISSION
  // =========================================================

  hasPermission(permissionCode: string): boolean {

    const role = this.currentRole();

    if (!role) {
      return false;
    }

    if (role.trim().toLowerCase() === 'admin') {
      return true;
    }

    const requiredCode =
      this.normalizePermissionCode(permissionCode);

    const manualPermission =
      this.currentUserPermissions().some(permission => {

        const code = typeof permission === 'string'
          ? permission
          : permission.code;

        return this.normalizePermissionCode(code) === requiredCode;
      });

    if (manualPermission) {
      return true;
    }

    return this.roleService.roleHasPermission(
      role,
      requiredCode
    );
  }

  // =========================================================
  // CHECK ANOTHER USER PERMISSION
  // =========================================================

  userHasPermission(
    user: User,
    permissionCode: string
  ): boolean {

    if (!user.isActive) {
      return false;
    }

    const role = user.role;

    // Admin role
    if (
      role?.id === 1 ||
      role?.name?.trim().toLowerCase() === 'admin'
    ) {
      return true;
    }

    const requiredCode =
      this.normalizePermissionCode(permissionCode);

    // Check manually assigned permissions
    const manualPermission =
      user.permissions?.some(permission => {

        const code = typeof permission === 'string'
          ? permission
          : permission.code;

        return this.normalizePermissionCode(code) === requiredCode;
      }) ?? false;

    if (manualPermission) {
      return true;
    }

    // Check role permissions
    if (!role?.name) {
      return false;
    }

    return this.roleService.roleHasPermission(
      role.name,
      requiredCode
    );
  }

  // =========================================================
  // MULTIPLE PERMISSION CHECKS
  // =========================================================

  hasAnyPermission(permissions: string[]): boolean {

    return permissions.some(permission =>
      this.hasPermission(permission)
    );
  }

  hasAllPermissions(permissions: string[]): boolean {

    return permissions.every(permission =>
      this.hasPermission(permission)
    );
  }

  // =========================================================
  // ROLE CHECKS
  // =========================================================

  isAdmin(): boolean {
    return this.currentRole()?.trim().toLowerCase() === 'admin';
  }

  isManager(): boolean {
    return this.currentRole()?.trim().toLowerCase() === 'manager';
  }

  isDispenser(): boolean {
    return this.currentRole()?.trim().toLowerCase() === 'dispenser';
  }

  // =========================================================
  // ROLE MANAGEMENT
  // =========================================================

  canManageRoles(): boolean {

    return this.hasAnyPermission([
      'accounts.roles_add',
      'accounts.roles_change',
      'accounts.roles_delete',
      'accounts.roles_assign_permissions'
    ]);
  }

  canViewRoles(): boolean {
    return this.hasPermission('accounts.roles_view');
  }

  canCreateRoles(): boolean {
    return this.hasPermission('accounts.roles_add');
  }

  canEditRoles(): boolean {
    return this.hasPermission('accounts.roles_change');
  }

  canDeleteRoles(): boolean {
    return this.hasPermission('accounts.roles_delete');
  }

  canAssignRolePermissions(): boolean {
    return this.hasPermission('accounts.roles_assign_permissions');
  }

  // =========================================================
  // USER MANAGEMENT PERMISSIONS
  // =========================================================

  canViewUsers(): boolean {
    return this.hasPermission('accounts.users_view');
  }

  canCreateUsers(): boolean {
    return this.hasPermission('accounts.users_add');
  }

  canEditUsers(): boolean {
    return this.hasPermission('accounts.users_change');
  }

  canAssignRoles(): boolean {
    return this.hasPermission('accounts.users_assign_role');
  }

  canChangeUserStatus(): boolean {
    return this.hasPermission('accounts.users_change');
  }

  canDeleteUsers(): boolean {
    return this.hasPermission('accounts.users_delete');
  }
}
