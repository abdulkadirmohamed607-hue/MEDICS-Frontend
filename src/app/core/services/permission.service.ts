
import {
  Injectable,
  signal
} from '@angular/core';

import { Permission } from '../models/permission';
import { User } from '../models/user';

import { RoleService } from './role.service';

type UserRole = 'Admin' | 'Manager' | 'Dispenser';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {

  // =========================================================
  // CURRENT ROLE
  // Null means no authenticated user.
  // =========================================================

  private readonly currentRole =
    signal<UserRole | null>(null);


  // =========================================================
  // CURRENT USER MANUAL PERMISSIONS
  // =========================================================

  private readonly currentUserPermissions =
    signal<Permission[]>([]);


  constructor(
    private readonly roleService: RoleService
  ) {}


  // =========================================================
  // GET CURRENT ROLE
  // =========================================================

  getCurrentRole(): UserRole | null {

    return this.currentRole();

  }


  // =========================================================
  // SET CURRENT ROLE
  // =========================================================

  setCurrentRole(
    role: UserRole
  ): void {

    this.currentRole.set(role);

  }


  // =========================================================
  // SET CURRENT USER PERMISSIONS
  // =========================================================

  setCurrentUserPermissions(
    permissions: Permission[]
  ): void {

    this.currentUserPermissions.set(
      [...permissions]
    );

  }


  // =========================================================
  // GET CURRENT USER PERMISSIONS
  // =========================================================

  getCurrentUserPermissions(): Permission[] {

    return this.currentUserPermissions();

  }


  // =========================================================
  // CLEAR CURRENT USER
  // LOGOUT / RESET SESSION
  // =========================================================

  clearCurrentUser(): void {

    this.currentRole.set(null);

    this.currentUserPermissions.set([]);

  }


  // =========================================================
  // CHECK CURRENT USER PERMISSION
  // =========================================================

  hasPermission(
    permissionCode: string
  ): boolean {

    const role = this.currentRole();

    // -------------------------------------------------------
    // NO AUTHENTICATED USER
    // -------------------------------------------------------

    if (!role) {

      return false;

    }


    // -------------------------------------------------------
    // ADMIN ALWAYS HAS EVERYTHING
    // -------------------------------------------------------

    if (role === 'Admin') {

      return true;

    }


    // -------------------------------------------------------
    // MANUALLY ASSIGNED PERMISSION
    // -------------------------------------------------------

    const manualPermission =
      this.currentUserPermissions()
        .some(
          permission =>
            permission.code === permissionCode
        );


    if (manualPermission) {

      return true;

    }


    // -------------------------------------------------------
    // ROLE PERMISSION
    // -------------------------------------------------------

    return this.roleService.roleHasPermission(
      role,
      permissionCode
    );

  }


  // =========================================================
  // CHECK SPECIFIC USER PERMISSION
  // =========================================================

  userHasPermission(
    user: User,
    permissionCode: string
  ): boolean {

    // -------------------------------------------------------
    // INACTIVE USER
    // -------------------------------------------------------

    if (!user.isActive) {

      return false;

    }


    // -------------------------------------------------------
    // ADMIN
    // -------------------------------------------------------

    if (user.role.name === 'Admin') {

      return true;

    }


    // -------------------------------------------------------
    // MANUALLY ASSIGNED PERMISSION
    // -------------------------------------------------------

    const manualPermission =
      user.permissions?.some(
        permission =>
          permission.code === permissionCode
      ) ?? false;


    if (manualPermission) {

      return true;

    }


    // -------------------------------------------------------
    // ROLE PERMISSION
    // -------------------------------------------------------

    return this.roleService.roleHasPermission(
      user.role.name,
      permissionCode
    );

  }


  // =========================================================
  // CHECK ANY PERMISSION
  // =========================================================

  hasAnyPermission(
    permissions: string[]
  ): boolean {

    return permissions.some(
      permission =>
        this.hasPermission(permission)
    );

  }


  // =========================================================
  // CHECK ALL PERMISSIONS
  // =========================================================

  hasAllPermissions(
    permissions: string[]
  ): boolean {

    return permissions.every(
      permission =>
        this.hasPermission(permission)
    );

  }


  // =========================================================
  // ADMIN
  // =========================================================

  isAdmin(): boolean {

    return this.currentRole() === 'Admin';

  }


  // =========================================================
  // MANAGER
  // =========================================================

  isManager(): boolean {

    return this.currentRole() === 'Manager';

  }


  // =========================================================
  // DISPENSER
  // =========================================================

  isDispenser(): boolean {

    return this.currentRole() === 'Dispenser';

  }


  // =========================================================
  // USERS PERMISSIONS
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
