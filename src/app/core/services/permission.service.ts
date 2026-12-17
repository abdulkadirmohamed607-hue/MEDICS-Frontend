
import {
  Injectable,
  signal
} from '@angular/core';

import { Permission } from '../models/permission';
import { User } from '../models/user';
import { RoleService } from './role.service';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {

  private readonly currentRole = signal<string | null>(null);

  private readonly currentUserPermissions =
    signal<Permission[]>([]);

  constructor(
    private readonly roleService: RoleService
  ) {}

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
  // USER PERMISSIONS
  // =========================================================

  setCurrentUserPermissions(
    permissions: Permission[]
  ): void {
    this.currentUserPermissions.set([...permissions]);
  }

  getCurrentUserPermissions(): Permission[] {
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

    if (role === 'Admin') {
      return true;
    }

    const manualPermission = this.currentUserPermissions()
      .some(permission => permission.code === permissionCode);

    if (manualPermission) {
      return true;
    }

    return this.roleService.roleHasPermission(
      role,
      permissionCode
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

    if (user.role?.id === 1 || user.role?.name === 'Admin') {
      return true;
    }

    const manualPermission = user.permissions?.some(
      permission => permission.code === permissionCode
    ) ?? false;

    if (manualPermission) {
      return true;
    }

    if (!user.role) {
      return false;
    }

    return this.roleService.roleHasPermission(
      user.role.name,
      permissionCode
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
    return this.currentRole() === 'Admin';
  }

  isManager(): boolean {
    return this.currentRole() === 'Manager';
  }

  isDispenser(): boolean {
    return this.currentRole() === 'Dispenser';
  }

  // =========================================================
  // USER MANAGEMENT PERMISSIONS
  // =========================================================

  canViewUsers(): boolean {
    return this.hasPermission('users.view');
  }

  canCreateUsers(): boolean {
    return this.hasPermission('users.create');
  }

  canEditUsers(): boolean {
    return this.hasPermission('users.edit');
  }

  canAssignRoles(): boolean {
    return this.hasPermission('users.assign-role');
  }

  canChangeUserStatus(): boolean {
    return this.hasPermission('users.change-status');
  }

  canDeleteUsers(): boolean {
    return this.hasPermission('users.delete');
  }
}
