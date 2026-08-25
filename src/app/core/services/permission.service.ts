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

  // =========================================================
  // CURRENT ROLE
  // =========================================================

  private readonly currentRole =
    signal<
      'Admin'
      | 'Manager'
      | 'Dispenser'
    >('Admin');


  // =========================================================
  // CURRENT USER MANUAL PERMISSIONS
  // =========================================================

  private readonly currentUserPermissions =
    signal<Permission[]>([]);


  constructor(
    private readonly roleService: RoleService
  ) {}


  // =========================================================
  // CURRENT ROLE
  // =========================================================

  getCurrentRole():
    'Admin'
    | 'Manager'
    | 'Dispenser' {

    return this.currentRole();

  }


  // =========================================================
  // SET CURRENT ROLE
  // =========================================================

  setCurrentRole(
    role:
      'Admin'
      | 'Manager'
      | 'Dispenser'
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

  getCurrentUserPermissions():
    Permission[] {

    return this.currentUserPermissions();

  }


  // =========================================================
  // CHECK CURRENT USER PERMISSION
  // =========================================================

  hasPermission(
    permissionCode: string
  ): boolean {

    // -------------------------------------------------------
    // ADMIN ALWAYS HAS EVERYTHING
    // -------------------------------------------------------

    if (this.isAdmin()) {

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
      this.currentRole(),
      permissionCode
    );

  }


  // =========================================================
  // CHECK USER PERMISSION
  // =========================================================

  userHasPermission(
    user: User,
    permissionCode: string
  ): boolean {

    // -------------------------------------------------------
    // ADMIN
    // -------------------------------------------------------

    if (user.role.name === 'Admin') {

      return true;

    }


    // -------------------------------------------------------
    // MANUAL USER PERMISSION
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
  // CHECK ANY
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
  // CHECK ALL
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
  // USERS
  // =========================================================

  canViewUsers(): boolean {

    return this.hasPermission(
      'users.view'
    );

  }


  canCreateUsers(): boolean {

    return this.hasPermission(
      'users.create'
    );

  }


  canEditUsers(): boolean {

    return this.hasPermission(
      'users.edit'
    );

  }


  canAssignRoles(): boolean {

    return this.hasPermission(
      'users.assign-role'
    );

  }


  canChangeUserStatus(): boolean {

    return this.hasPermission(
      'users.change-status'
    );

  }


  canDeleteUsers(): boolean {

    return this.hasPermission(
      'users.delete'
    );

  }

}