
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { User } from '../models/user';
import { Role } from '../models/role';
import { Permission } from '../models/permission';

import { ApiService } from './api.service';
import { RoleService } from './role.service';

interface ApiUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;

  role_id: number | null;
  role_name: string | null;

  permissions: string[];
  is_active: boolean;

  employee_number?: string;
  phone_number?: string;
  job_title?: string;
  pf_number?: string;
  sub_department?: string;
  branch?: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

interface CreateUserPayload {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
}

interface AssignRoleResponse {
  message: string;
  user: ApiUser;
}

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {

  private readonly api = inject(ApiService);
  private readonly roleService = inject(RoleService);

  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    void this.loadUsers();
  }

  // =====================================================
  // PERMISSIONS MAPPING
  // =====================================================

  private mapPermission(
    code: string,
    index: number
  ): Permission {
    return {
      id: index + 1,
      code,
      name: code,
      description: code,
      module: code.split('.')[0] || 'General'
    };
  }

  // =====================================================
  // ROLE MAPPING
  // =====================================================

  private resolveRole(item: ApiUser): Role | undefined {

    if (!item.role_id) {
      return undefined;
    }

    const role = this.roleService.getRoleById(item.role_id);

    if (!role) {
      return {
        id: item.role_id,
        name: item.role_name || 'Unknown Role',
        description: '',
        permissions: [],
        isActive: true
      } as Role;
    }

    return {
      ...role,
      name: item.role_name || role.name
    };
  }

  // =====================================================
  // API USER MAPPING
  // =====================================================

  private mapApiUser(item: ApiUser): User {

    return {
      id: item.id,

      username: item.username,
      email: item.email,

      firstName: item.first_name || '',
      lastName: item.last_name || '',

      employeeNumber: item.employee_number,
      phoneNumber: item.phone_number,
      jobTitle: item.job_title,
      pfNumber: item.pf_number,
      subDepartment: item.sub_department,
      branch: item.branch,

      role: this.resolveRole(item),

      permissions: (item.permissions || []).map(
        (code, index) => this.mapPermission(code, index)
      ),

      isActive: item.is_active
    };
  }

  // =====================================================
  // LOAD USERS
  // =====================================================

  async loadUsers(): Promise<void> {

    this.loading.set(true);
    this.error.set(null);

    try {

      const response = await firstValueFrom(
        this.api.get<ApiUser[] | PaginatedResponse<ApiUser>>(
          'accounts/users/'
        )
      );

      const results = Array.isArray(response)
        ? response
        : response?.results || [];

      this.users.set(
        results.map(item => this.mapApiUser(item))
      );

    } catch (error: unknown) {

      console.error('Failed to load users:', error);

      this.error.set(
        this.getErrorMessage(
          error,
          'Unable to load users from the database.'
        )
      );

    } finally {

      this.loading.set(false);

    }
  }

  // =====================================================
  // GET USER BY ID
  // =====================================================

  getUserById(id: number): User | undefined {

    return this.users().find(
      user => user.id === id
    );
  }

  // =====================================================
  // GET USER BY USERNAME
  // =====================================================

  getUserByUsername(username: string): User | undefined {

    const normalizedUsername = username.trim().toLowerCase();

    return this.users().find(
      user =>
        user.username?.trim().toLowerCase() === normalizedUsername
    );
  }

  // =====================================================
  // CHECK USERNAME EXISTS
  // =====================================================

  usernameExists(
    username: string,
    excludeId?: number
  ): boolean {

    const normalizedUsername = username.trim().toLowerCase();

    return this.users().some(user =>
      user.username?.trim().toLowerCase() === normalizedUsername &&
      user.id !== excludeId
    );
  }

  // =====================================================
  // NEXT USER ID
  // =====================================================

  getNextUserId(): number {

    return Math.max(
      0,
      ...this.users().map(user => user.id)
    ) + 1;
  }

  // =====================================================
  // ADD USER
  // =====================================================

  async addUser(
    payload: CreateUserPayload,
    roleId?: number
  ): Promise<User> {

    try {

      const response = await firstValueFrom(
        this.api.post<ApiUser>(
          'accounts/users/',
          payload
        )
      );

      let createdUser = response;

      if (roleId !== undefined && roleId !== null) {

        const assignment = await firstValueFrom(
          this.api.post<AssignRoleResponse>(
            `accounts/users/${response.id}/assign-role/`,
            {
              role_id: roleId
            }
          )
        );

        createdUser = assignment.user;
      }

      const user = this.mapApiUser(createdUser);

      this.users.update(current => {

        const existing = current.filter(
          item => item.id !== user.id
        );

        return [...existing, user];

      });

      return user;

    } catch (error: unknown) {

      console.error('Failed to add user:', error);

      throw error;

    }
  }

  // =====================================================
  // UPDATE USER
  // =====================================================

  async updateUser(
    user: User,
    roleId?: number,
    password?: string
  ): Promise<User> {

    try {

      const payload: Record<string, unknown> = {
        username: user.username,
        email: user.email,

        first_name: user.firstName,
        last_name: user.lastName,

        is_active: user.isActive,

        employee_number: user.employeeNumber,
        phone_number: user.phoneNumber,
        job_title: user.jobTitle,
        pf_number: user.pfNumber,
        sub_department: user.subDepartment,
        branch: user.branch
      };

      // Send password only when a new password is provided.
      // Never send an empty password.
      if (password && password.trim().length > 0) {
        payload['password'] = password;
      }

      const response = await firstValueFrom(
        this.api.patch<ApiUser>(
          `accounts/users/${user.id}/`,
          payload
        )
      );

      let updatedUser = response;

      // Update role if roleId is provided
      if (roleId !== undefined && roleId !== null) {

        const assignment = await firstValueFrom(
          this.api.post<AssignRoleResponse>(
            `accounts/users/${user.id}/assign-role/`,
            {
              role_id: roleId
            }
          )
        );

        updatedUser = assignment.user;
      }

      const mappedUser = this.mapApiUser(updatedUser);

      this.users.update(current =>
        current.map(item =>
          item.id === mappedUser.id
            ? mappedUser
            : item
        )
      );

      return mappedUser;

    } catch (error: unknown) {

      console.error('Failed to update user:', error);

      throw error;

    }
  }

  // =====================================================
  // DELETE USER
  // =====================================================

  async deleteUser(id: number): Promise<void> {

    try {

      await firstValueFrom(
        this.api.delete<void>(
          `accounts/users/${id}/`
        )
      );

      this.users.update(current =>
        current.filter(user => user.id !== id)
      );

    } catch (error: unknown) {

      console.error('Failed to delete user:', error);

      throw error;

    }
  }

  // =====================================================
  // ASSIGN ROLE
  // =====================================================

  async assignRole(
    userId: number,
    roleId: number
  ): Promise<User> {

    try {

      const response = await firstValueFrom(
        this.api.post<AssignRoleResponse>(
          `accounts/users/${userId}/assign-role/`,
          {
            role_id: roleId
          }
        )
      );

      const user = this.mapApiUser(response.user);

      this.users.update(current =>
        current.map(item =>
          item.id === user.id
            ? user
            : item
        )
      );

      return user;

    } catch (error: unknown) {

      console.error('Failed to assign role:', error);

      throw error;

    }
  }

  // =====================================================
  // COUNT USERS BY ROLE
  // =====================================================

  getAssignedUserCount(roleId: number): number {

    return this.users().filter(
      user => user.role?.id === roleId
    ).length;
  }

  // =====================================================
  // REFRESH USER ROLES
  // =====================================================

  async refreshUserRoles(): Promise<void> {

    await this.roleService.loadRolesFromApi();

    this.users.update(current =>
      current.map(user => {

        const roleId = user.role?.id;

        if (!roleId) {
          return user;
        }

        const role = this.roleService.getRoleById(roleId);

        return {
          ...user,
          role: role
            ? { ...role }
            : user.role
        };

      })
    );

  }

  // =====================================================
  // ERROR MESSAGE HANDLER
  // =====================================================

  private getErrorMessage(
    error: unknown,
    fallback: string
  ): string {

    const err = error as {
      message?: string;
      error?: Record<string, unknown> | string;
    };

    const body = err?.error;

    if (typeof body === 'string') {
      return body;
    }

    if (body && typeof body === 'object') {

      if (body['detail']) {
        return String(body['detail']);
      }

      if (body['message']) {
        return String(body['message']);
      }

      for (const [key, value] of Object.entries(body)) {

        if (Array.isArray(value) && value.length > 0) {
          return `${key}: ${String(value[0])}`;
        }

        if (typeof value === 'string') {
          return `${key}: ${value}`;
        }
      }
    }

    return err?.message || fallback;
  }
}
