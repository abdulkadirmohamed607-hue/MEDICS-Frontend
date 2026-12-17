
import {
  Injectable,
  inject,
  signal,
  PLATFORM_ID
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';

import { User } from '../models/user';
import { Role } from '../models/role';
import { RoleService } from './role.service';

interface StoredUser extends Omit<User, 'role'> {
  roleId?: number;
  roleName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {

  private readonly roleService = inject(RoleService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly storageKey = 'medics_employees';

  private nextUserId = 4;

  // =====================================================
  // GET ROLE
  // =====================================================

  private getRole(roleName: string): Role {
    const role = this.roleService.getRoleByName(roleName);

    if (!role) {
      throw new Error(`Role "${roleName}" was not found.`);
    }

    return role;
  }

  // =====================================================
  // DEFAULT USERS
  // =====================================================

  private createDefaultUsers(): User[] {
    return [
      {
        id: 1,
        username: 'admin',
        firstName: 'System',
        lastName: 'Administrator',
        email: 'admin@medics.com',
        role: this.getRole('Admin'),
        permissions: [],
        isActive: true
      },
      {
        id: 2,
        username: 'manager',
        firstName: 'John',
        lastName: 'Manager',
        email: 'manager@medics.com',
        role: this.getRole('Manager'),
        permissions: [],
        isActive: true
      },
      {
        id: 3,
        username: 'dispenser',
        firstName: 'Asha',
        lastName: 'Dispenser',
        email: 'dispenser@medics.com',
        role: this.getRole('Dispenser'),
        permissions: [],
        isActive: true
      }
    ];
  }

  // =====================================================
  // EMPLOYEE SIGNAL
  // =====================================================

  readonly users = signal<User[]>(this.createDefaultUsers());

  constructor() {
    this.restoreEmployees();
  }

  // =====================================================
  // SAVE EMPLOYEES
  // =====================================================

  private saveEmployees(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const storedUsers: StoredUser[] = this.users().map(user => {
      const {
        role,
        ...userDetails
      } = user;

      return {
        ...userDetails,
        roleId: role?.id,
        roleName: role?.name
      };
    });

    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify(storedUsers)
      );
    } catch (error) {
      console.error(
        'Unable to save employee records.',
        error
      );
    }
  }

  // =====================================================
  // RESTORE EMPLOYEES
  // =====================================================

  private restoreEmployees(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const savedEmployees = localStorage.getItem(this.storageKey);

    if (!savedEmployees) {
      return;
    }

    try {
      const storedUsers = JSON.parse(savedEmployees) as StoredUser[];

      if (!Array.isArray(storedUsers)) {
        console.error('Invalid employee storage format.');
        return;
      }

      const restoredUsers: User[] = storedUsers.map(storedUser => {
        const {
          roleId,
          roleName,
          ...userDetails
        } = storedUser;

        // Prefer stable role ID so renaming a role does not
        // break employee assignments.
        const role = roleId !== undefined
          ? this.roleService.getRoleById(roleId)
          : undefined;

        // Backward compatibility with older saved records.
        const resolvedRole = role ??
          (roleName
            ? this.roleService.getRoleByName(roleName)
            : undefined);

        return {
          ...userDetails,
          role: resolvedRole
        };
      });

      if (restoredUsers.length === 0) {
        return;
      }

      this.users.set(restoredUsers);

      this.nextUserId = Math.max(
        4,
        ...restoredUsers.map(user => user.id + 1)
      );

    } catch (error) {
      console.error(
        'Unable to restore saved employee records.',
        error
      );
    }
  }

  // =====================================================
  // REFRESH EMPLOYEE ROLE REFERENCES
  // =====================================================

  refreshUserRoles(): void {
    this.users.update(current =>
      current.map(user => {
        if (!user.role) {
          return user;
        }

        const updatedRole = this.roleService.getRoleById(
          user.role.id
        );

        return {
          ...user,
          role: updatedRole
        };
      })
    );

    this.saveEmployees();
  }

  // =====================================================
  // COUNT EMPLOYEES ASSIGNED TO A ROLE
  // =====================================================

  getAssignedUserCount(roleId: number): number {
    return this.users().filter(
      user => user.role?.id === roleId
    ).length;
  }

  // =====================================================
  // GENERATE NEXT USER ID
  // =====================================================

  getNextUserId(): number {
    const currentMaximumId = Math.max(
      0,
      ...this.users().map(user => user.id)
    );

    this.nextUserId = Math.max(
      this.nextUserId,
      currentMaximumId + 1
    );

    return this.nextUserId++;
  }

  // =====================================================
  // ADD EMPLOYEE
  // =====================================================

  addUser(user: User): void {
    this.users.update(current => [
      ...current,
      user
    ]);

    this.saveEmployees();
  }

  // =====================================================
  // UPDATE EMPLOYEE
  // =====================================================

  updateUser(updatedUser: User): void {
    this.users.update(current =>
      current.map(user =>
        user.id === updatedUser.id
          ? updatedUser
          : user
      )
    );

    this.saveEmployees();
  }

  // =====================================================
  // DELETE EMPLOYEE
  // =====================================================

  deleteUser(userId: number): void {
    if (userId === 1) {
      return;
    }

    this.users.update(current =>
      current.filter(user => user.id !== userId)
    );

    this.saveEmployees();
  }

  // =====================================================
  // GET EMPLOYEE BY ID
  // =====================================================

  getUserById(userId: number): User | undefined {
    return this.users().find(
      user => user.id === userId
    );
  }

  // =====================================================
  // GET EMPLOYEE BY USERNAME
  // =====================================================

  getUserByUsername(username: string): User | undefined {
    const normalized = username.trim().toLowerCase();

    return this.users().find(user =>
      user.username?.toLowerCase() === normalized
    );
  }

  // =====================================================
  // CHECK DUPLICATE USERNAME
  // =====================================================

  usernameExists(
    username: string,
    excludeUserId?: number
  ): boolean {
    const normalized = username.trim().toLowerCase();

    return this.users().some(user =>
      user.username?.toLowerCase() === normalized &&
      user.id !== excludeUserId
    );
  }

  // =====================================================
  // ASSIGN ROLE
  // =====================================================

  assignRole(
    userId: number,
    roleName: string
  ): boolean {
    const user = this.getUserById(userId);
    const role = this.roleService.getRoleByName(roleName);

    if (!user || !role) {
      return false;
    }

    this.updateUser({
      ...user,
      role
    });

    return true;
  }

  // =====================================================
  // ASSIGN PERMISSIONS
  // =====================================================

  assignPermissions(
    userId: number,
    permissionCodes: string[]
  ): boolean {
    const user = this.getUserById(userId);

    if (!user || user.role?.id === 1) {
      return false;
    }

    const allPermissions =
      this.roleService.getAllPermissions();

    const selectedPermissions = allPermissions.filter(
      permission =>
        permissionCodes.includes(permission.code)
    );

    this.updateUser({
      ...user,
      permissions: selectedPermissions
    });

    return true;
  }
}
