
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ApiService } from './api.service';
import { Role } from '../models/role';
import { Permission } from '../models/permission';

// =====================================================
// API INTERFACES
// =====================================================

interface ApiPermission {
  id: number;
  name: string;
  codename: string;
  app_label: string;
  full_name: string;
}

interface ApiRole {
  id: number;
  name: string;
  description: string;
  permissions: string[];
  is_active?: boolean;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// =====================================================
// ROLE SERVICE
// =====================================================

@Injectable({
  providedIn: 'root'
})
export class RoleService {

  private readonly api = inject(ApiService);

  // =====================================================
  // STATE
  // =====================================================

  private readonly roles = signal<Role[]>([]);
  private readonly allPermissions = signal<Permission[]>([]);
  private readonly apiPermissions = signal<ApiPermission[]>([]);

  readonly loading = signal(false);

  private readonly rolesEndpoint = 'accounts/roles/';
  private readonly permissionsEndpoint = 'accounts/permissions/';

  // =====================================================
  // GETTERS
  // =====================================================

  getRoles(): Role[] {
    return this.roles();
  }

  getAllPermissions(): Permission[] {
    return this.allPermissions();
  }

  getPermissionByCode(code: string): Permission | undefined {
    return this.allPermissions().find(
      permission => permission.code === code
    );
  }

  getRoleById(id: number): Role | undefined {
    return this.roles().find(
      role => role.id === id
    );
  }

  getRoleByName(name: string): Role | undefined {
    return this.roles().find(
      role => role.name.toLowerCase() === name.toLowerCase()
    );
  }

  // =====================================================
  // READ ALL PAGINATION PAGES
  // =====================================================

  private async getAllPages<T>(
    endpoint: string
  ): Promise<T[]> {

    const allResults: T[] = [];

    let nextUrl: string | null = endpoint;

    while (nextUrl !== null) {

      const currentUrl: string = nextUrl;

      const response: T[] | PaginatedResponse<T> =
        await firstValueFrom(
          this.api.get<T[] | PaginatedResponse<T>>(currentUrl)
        );

      if (Array.isArray(response)) {

        allResults.push(...response);

        break;
      }

      allResults.push(...response.results);

      nextUrl = response.next;
    }

    return allResults;
  }

  // =====================================================
  // PERMISSION MODULE MAPPING
  // =====================================================

  private getModule(codename: string): string {

    if (codename.startsWith('dashboard_')) {
      return 'Dashboard';
    }

    if (
      codename.startsWith('users_') ||
      codename.startsWith('roles_')
    ) {
      return 'Users';
    }

    if (
      codename.startsWith('storage_') ||
      codename.startsWith('inventory_') ||
      codename.startsWith('stock_levels_') ||
      codename.startsWith('stock_taking_') ||
      codename.startsWith('bin_card_') ||
      codename.startsWith('pricing_')
    ) {
      return 'Storage';
    }

    if (
      codename.startsWith('customers_') ||
      codename.startsWith('billing_') ||
      codename.startsWith('sales_')
    ) {
      return 'POS';
    }

    if (codename.startsWith('reports_')) {
      return 'Reports';
    }

    if (
      codename.startsWith('administration_') ||
      codename.startsWith('settings_') ||
      codename.startsWith('audit_logs_')
    ) {
      return 'Administration';
    }

    return 'Administration';
  }

  // =====================================================
  // PERMISSION DESCRIPTION
  // =====================================================

  private getPermissionDescription(codename: string): string {

    const descriptions: Record<string, string> = {

      dashboard_view: 'View system dashboard',

      users_view: 'View employees and users',
      users_add: 'Create new users',
      users_change: 'Edit user information',
      users_delete: 'Delete users',
      users_assign_role: 'Assign roles to users',

      roles_view: 'View system roles',
      roles_add: 'Create new roles',
      roles_change: 'Edit existing roles',
      roles_delete: 'Delete roles',
      roles_assign_permissions: 'Assign permissions to roles',

      administration_view: 'View administration module',
      settings_view: 'View system settings',
      settings_change: 'Modify system settings',
      audit_logs_view: 'View audit logs',

      storage_view: 'View storage module',
      inventory_view: 'View medicine inventory',
      inventory_manage: 'Manage inventory',
      stock_levels_view: 'View stock levels',
      stock_taking_manage: 'Manage stock taking',
      bin_card_view: 'View bin cards',
      pricing_manage: 'Manage medicine pricing',

      customers_view: 'View customers',
      customers_add: 'Register customers',
      customers_change: 'Edit customer information',

      billing_view: 'View billing records',
      billing_create: 'Create bills',
      billing_approve: 'Approve bills',
      billing_send_cashier: 'Send bills to cashier',
      billing_dispense: 'Dispense medicines',

      sales_view: 'View sales',
      sales_create: 'Create sales',
      sales_refund: 'Process sales refunds',

      reports_view: 'View reports',
      reports_export: 'Export reports'
    };

    return descriptions[codename] ??
      codename.replace(/_/g, ' ');
  }

  // =====================================================
  // PERMISSION DISPLAY NAME
  // =====================================================

  private getPermissionDisplayName(
    name: string,
    codename: string
  ): string {

    if (name?.trim()) {
      return name;
    }

    return codename
      .replace(/_/g, ' ')
      .replace(/\b\w/g, character => character.toUpperCase());
  }

  // =====================================================
  // LOAD PERMISSIONS FROM API
  // =====================================================

  async loadPermissionsFromApi(): Promise<void> {

    const permissions = await this.getAllPages<ApiPermission>(
      this.permissionsEndpoint
    );

    this.apiPermissions.set(permissions);

    const mappedPermissions: Permission[] = permissions.map(item => ({

      id: item.id,

      code: item.full_name ||
        `${item.app_label}.${item.codename}`,

      name: this.getPermissionDisplayName(
        item.name,
        item.codename
      ),

      description: this.getPermissionDescription(
        item.codename
      ),

      module: this.getModule(item.codename)

    }));

    this.allPermissions.set(mappedPermissions);
  }

  // =====================================================
  // MAP API ROLE
  // =====================================================

  private mapApiRole(item: ApiRole): Role {

    const isAdmin =
      item.name.toLowerCase() === 'admin';

    const rolePermissions = isAdmin
      ? this.allPermissions()
      : this.allPermissions().filter(permission =>
          (item.permissions ?? []).includes(permission.code)
        );

    return {
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      permissions: rolePermissions
    };
  }

  // =====================================================
  // LOAD ROLES FROM API
  // =====================================================

  async loadRolesFromApi(): Promise<void> {

    this.loading.set(true);

    try {

      await this.loadPermissionsFromApi();

      const apiRoles = await this.getAllPages<ApiRole>(
        this.rolesEndpoint
      );

      this.roles.set(
        apiRoles.map(role => this.mapApiRole(role))
      );

    } catch (error) {

      console.error(
        'Failed to load roles:',
        error
      );

      throw error;

    } finally {

      this.loading.set(false);
    }
  }

  // =====================================================
  // CHECK ROLE PERMISSION
  // =====================================================

  roleHasPermission(
    roleName: string,
    permissionCode: string
  ): boolean {

    const role = this.getRoleByName(roleName);

    if (!role) {
      return false;
    }

    if (role.name.toLowerCase() === 'admin') {
      return true;
    }

    return role.permissions.some(
      permission => permission.code === permissionCode
    );
  }

  // =====================================================
  // GET PERMISSION CODES
  // =====================================================

  getPermissionCodes(role: Role): string[] {

    return role.permissions.map(
      permission => permission.code
    );
  }

  // =====================================================
  // ADD ROLE
  // =====================================================

  async addRole(
    name: string,
    description: string
  ): Promise<boolean> {

    try {

      const roleName = name.trim();

      if (
        !roleName ||
        roleName.toLowerCase() === 'admin'
      ) {
        return false;
      }

      const duplicate = this.roles().some(
        role =>
          role.name.toLowerCase() === roleName.toLowerCase()
      );

      if (duplicate) {
        return false;
      }

      await firstValueFrom(
        this.api.post(this.rolesEndpoint, {
          name: roleName,
          description: description.trim()
        })
      );

      await this.loadRolesFromApi();

      return true;

    } catch (error) {

      console.error(
        'Failed to create role:',
        error
      );

      return false;
    }
  }

  // =====================================================
  // UPDATE ROLE DETAILS
  // =====================================================

  async updateRoleDetails(
    id: number,
    name: string,
    description: string
  ): Promise<boolean> {

    try {

      const role = this.getRoleById(id);

      if (
        !role ||
        role.name.toLowerCase() === 'admin'
      ) {
        return false;
      }

      const roleName = name.trim();

      if (
        !roleName ||
        roleName.toLowerCase() === 'admin'
      ) {
        return false;
      }

      const duplicate = this.roles().some(
        item =>
          item.name.toLowerCase() === roleName.toLowerCase() &&
          item.id !== id
      );

      if (duplicate) {
        return false;
      }

      await firstValueFrom(
        this.api.patch(`${this.rolesEndpoint}${id}/`, {
          name: roleName,
          description: description.trim()
        })
      );

      await this.loadRolesFromApi();

      return true;

    } catch (error) {

      console.error(
        'Failed to update role:',
        error
      );

      return false;
    }
  }

  // =====================================================
  // DELETE ROLE
  // =====================================================

  async deleteRole(
    id: number,
    assignedUserCount = 0
  ): Promise<boolean> {

    try {

      const role = this.getRoleById(id);

      if (
        !role ||
        role.name.toLowerCase() === 'admin'
      ) {
        return false;
      }

      if (assignedUserCount > 0) {
        return false;
      }

      await firstValueFrom(
        this.api.delete(`${this.rolesEndpoint}${id}/`)
      );

      await this.loadRolesFromApi();

      return true;

    } catch (error) {

      console.error(
        'Failed to delete role:',
        error
      );

      return false;
    }
  }

  // =====================================================
  // UPDATE ROLE PERMISSIONS
  // =====================================================

  async updateRolePermissions(
    id: number,
    permissionCodes: string[]
  ): Promise<boolean> {

    try {

      const role = this.getRoleById(id);

      if (
        !role ||
        role.name.toLowerCase() === 'admin'
      ) {
        return false;
      }

      const permissionIds = permissionCodes.map(code => {

        const permission = this.apiPermissions().find(
          item =>
            item.full_name === code ||
            `${item.app_label}.${item.codename}` === code
        );

        return permission?.id;
      });

      if (permissionIds.some(id => id === undefined)) {

        console.error(
          'Some permission codes could not be mapped to IDs.',
          permissionCodes
        );

        return false;
      }

      await firstValueFrom(
        this.api.post(
          `${this.rolesEndpoint}${id}/permissions/`,
          {
            permission_ids: permissionIds
          }
        )
      );

      await this.loadRolesFromApi();

      return true;

    } catch (error) {

      console.error(
        'Failed to update role permissions:',
        error
      );

      return false;
    }
  }
}
