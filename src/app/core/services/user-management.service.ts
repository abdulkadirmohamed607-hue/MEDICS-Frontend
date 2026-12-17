
import { Injectable, inject, signal } from '@angular/core';

import { User } from '../models/user';
import { Role } from '../models/role';
import { RoleService } from './role.service';

type UserRoleName = 'Admin' | 'Manager' | 'Dispenser';

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {

  private readonly roleService = inject(RoleService);

  private nextUserId = 4;

  private getRole(roleName: UserRoleName): Role {
    const role = this.roleService.getRoleByName(roleName);

    if (!role) {
      throw new Error(`Role "${roleName}" was not found.`);
    }

    return role;
  }

  readonly users = signal<User[]>([
    {
      id: 1,
      firstName: 'System',
      lastName: 'Administrator',
      email: 'admin@medics.com',
      role: this.getRole('Admin'),
      permissions: [],
      isActive: true
    },
    {
      id: 2,
      firstName: 'John',
      lastName: 'Manager',
      email: 'manager@medics.com',
      role: this.getRole('Manager'),
      permissions: [],
      isActive: true
    },
    {
      id: 3,
      firstName: 'Asha',
      lastName: 'Dispenser',
      email: 'dispenser@medics.com',
      role: this.getRole('Dispenser'),
      permissions: [],
      isActive: true
    }
  ]);

  getNextUserId(): number {
    return this.nextUserId++;
  }

  addUser(user: User): void {
    this.users.update(current => [...current, user]);
  }

  updateUser(updatedUser: User): void {
    this.users.update(current =>
      current.map(user =>
        user.id === updatedUser.id ? updatedUser : user
      )
    );
  }

  deleteUser(userId: number): void {
    if (userId === 1) {
      return;
    }

    this.users.update(current =>
      current.filter(user => user.id !== userId)
    );
  }

  getUserById(userId: number): User | undefined {
    return this.users().find(user => user.id === userId);
  }
}
