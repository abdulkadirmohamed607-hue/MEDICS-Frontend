
import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { User } from '../../core/models/user';
import { Role } from '../../core/models/role';

import { PermissionService } from '../../core/services/permission.service';
import { RoleService } from '../../core/services/role.service';
import { UserManagementService } from '../../core/services/user-management.service';

type UserRoleName = 'Admin' | 'Manager' | 'Dispenser';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class Users {

  // =========================================================
  // SERVICES
  // =========================================================

  private readonly permissionService = inject(PermissionService);
  private readonly roleService = inject(RoleService);
  private readonly userStore = inject(UserManagementService);

  // =========================================================
  // TOP BAR DETAILS
  // =========================================================

  username = 'System Administrator';
  role = 'Admin';

  // =========================================================
  // SHARED USERS
  // =========================================================

  users = this.userStore.users;

  // =========================================================
  // SEARCH AND FILTER
  // =========================================================

  searchTerm = signal('');

  filteredUsers = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();

    if (!search) {
      return this.users();
    }

    return this.users().filter(user => {
      const fullName =
        `${user.firstName} ${user.lastName}`.toLowerCase();

      const email = (user.email ?? '').toLowerCase();
      const roleName = (user.role?.name ?? '').toLowerCase();

      return (
        fullName.includes(search) ||
        email.includes(search) ||
        roleName.includes(search)
      );
    });
  });

  // =========================================================
  // USER MODAL
  // =========================================================

  showUserModal = signal(false);
  isEditMode = signal(false);
  selectedUserId = signal<number | null>(null);

  // =========================================================
  // USER FORM
  // =========================================================

  formFirstName = '';
  formLastName = '';
  formEmail = '';
  formRole: UserRoleName = 'Dispenser';
  formStatus = true;

  // =========================================================
  // PERMISSION CHECKS
  // =========================================================

  hasPermission(permission: string): boolean {
    return this.permissionService.hasPermission(permission);
  }

  isAdmin(): boolean {
    return this.permissionService.isAdmin();
  }

  isManager(): boolean {
    return this.permissionService.isManager();
  }

  isDispenser(): boolean {
    return this.permissionService.isDispenser();
  }

  canViewUsers(): boolean {
    return this.permissionService.canViewUsers();
  }

  canCreateUsers(): boolean {
    return this.permissionService.canCreateUsers();
  }

  canEditUsers(): boolean {
    return this.permissionService.canEditUsers();
  }

  canAssignRoles(): boolean {
    return this.permissionService.canAssignRoles();
  }

  canChangeUserStatus(): boolean {
    return this.permissionService.canChangeUserStatus();
  }

  canDeleteUsers(): boolean {
    return this.permissionService.canDeleteUsers();
  }

  // =========================================================
  // ROLES
  // =========================================================

  getRoles(): Role[] {
    const allowedRoles: UserRoleName[] = [
      'Admin',
      'Manager',
      'Dispenser'
    ];

    return this.roleService.getRoles().filter(role =>
      allowedRoles.includes(role.name as UserRoleName)
    );
  }

  getRole(roleName: UserRoleName): Role {
    const role = this.roleService.getRoleByName(roleName);

    if (!role) {
      throw new Error(`Role "${roleName}" was not found.`);
    }

    return role;
  }

  // =========================================================
  // OPEN ADD USER
  // =========================================================

  openAddUser(): void {
    if (!this.canCreateUsers()) {
      alert('You do not have permission to create users.');
      return;
    }

    this.isEditMode.set(false);
    this.selectedUserId.set(null);

    this.resetForm();
    this.showUserModal.set(true);
  }

  // =========================================================
  // OPEN EDIT USER
  // =========================================================

  openEditUser(user: User): void {
    if (!this.canEditUsers()) {
      alert('You do not have permission to edit users.');
      return;
    }

    this.isEditMode.set(true);
    this.selectedUserId.set(user.id);

    this.formFirstName = user.firstName;
    this.formLastName = user.lastName;
    this.formEmail = user.email;

    this.formRole = user.role
      ? this.normalizeRole(user.role.name)
      : 'Dispenser';

    this.formStatus = user.isActive;

    this.showUserModal.set(true);
  }

  // =========================================================
  // NORMALIZE ROLE
  // =========================================================

  private normalizeRole(roleName: string): UserRoleName {
    const normalized = roleName.trim().toLowerCase();

    if (
      normalized === 'admin' ||
      normalized === 'administrator'
    ) {
      return 'Admin';
    }

    if (normalized === 'manager') {
      return 'Manager';
    }

    return 'Dispenser';
  }

  // =========================================================
  // CLOSE MODAL
  // =========================================================

  closeModal(): void {
    this.showUserModal.set(false);
    this.resetForm();

    this.selectedUserId.set(null);
    this.isEditMode.set(false);
  }

  // =========================================================
  // RESET FORM
  // =========================================================

  resetForm(): void {
    this.formFirstName = '';
    this.formLastName = '';
    this.formEmail = '';
    this.formRole = 'Dispenser';
    this.formStatus = true;
  }

  // =========================================================
  // VALIDATE USER FORM
  // =========================================================

  private validateUserForm(): boolean {
    const firstName = this.formFirstName.trim();
    const lastName = this.formLastName.trim();
    const email = this.formEmail.trim().toLowerCase();

    if (!firstName) {
      alert('Please enter first name.');
      return false;
    }

    if (!lastName) {
      alert('Please enter last name.');
      return false;
    }

    if (!email) {
      alert('Please enter email.');
      return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      alert('Please enter a valid email address.');
      return false;
    }

    const duplicateEmail = this.users().some(user =>
      user.email.toLowerCase() === email &&
      user.id !== this.selectedUserId()
    );

    if (duplicateEmail) {
      alert('A user with this email address already exists.');
      return false;
    }

    return true;
  }

  // =========================================================
  // SAVE USER
  // =========================================================

  saveUser(): void {
    if (!this.validateUserForm()) {
      return;
    }

    const selectedRole: UserRoleName = this.canAssignRoles()
      ? this.formRole
      : 'Dispenser';

    // -------------------------------------------------------
    // EDIT USER
    // -------------------------------------------------------

    if (this.isEditMode()) {
      const id = this.selectedUserId();

      if (id === null) {
        alert('No user was selected.');
        return;
      }

      const existingUser = this.userStore.getUserById(id);

      if (!existingUser) {
        alert('The selected user could not be found.');
        return;
      }

      if (
        existingUser.id === 1 &&
        selectedRole !== 'Admin'
      ) {
        alert('The main administrator must remain Admin.');
        return;
      }

      const roleChanged =
        existingUser.role?.name !== selectedRole;

      if (roleChanged && !this.canAssignRoles()) {
        alert('You cannot change this user role.');
        return;
      }

      if (
        roleChanged &&
        !confirm(
          `Change ${existingUser.firstName}'s role to ${selectedRole}?`
        )
      ) {
        return;
      }

      this.userStore.updateUser({
        ...existingUser,
        firstName: this.formFirstName.trim(),
        lastName: this.formLastName.trim(),
        email: this.formEmail.trim().toLowerCase(),
        role: this.getRole(selectedRole),
        isActive: existingUser.id === 1
          ? true
          : this.formStatus
      });

      this.closeModal();
      return;
    }

    // -------------------------------------------------------
    // CREATE USER
    // -------------------------------------------------------

    if (!this.canCreateUsers()) {
      alert('You do not have permission to create users.');
      return;
    }

    if (!this.canAssignRoles() && this.formRole !== 'Dispenser') {
      alert('You can only create Dispenser accounts.');
      return;
    }

    const newUser: User = {
      id: this.userStore.getNextUserId(),
      username: this.formEmail.trim().toLowerCase(),
      firstName: this.formFirstName.trim(),
      lastName: this.formLastName.trim(),
      email: this.formEmail.trim().toLowerCase(),
      role: this.getRole(selectedRole),
      permissions: [],
      isActive: this.formStatus
    };

    this.userStore.addUser(newUser);

    this.closeModal();
  }

  // =========================================================
  // TOGGLE USER STATUS
  // =========================================================

  toggleUserStatus(user: User): void {
    if (!this.canChangeUserStatus()) {
      alert('You do not have permission to change user status.');
      return;
    }

    if (user.id === 1) {
      alert('The main administrator cannot be deactivated.');
      return;
    }

    const action = user.isActive ? 'deactivate' : 'activate';

    if (!confirm(
      `Are you sure you want to ${action} ${user.firstName} ${user.lastName}?`
    )) {
      return;
    }

    this.userStore.updateUser({
      ...user,
      isActive: !user.isActive
    });
  }

  // =========================================================
  // DELETE USER
  // =========================================================

  deleteUser(user: User): void {
    if (!this.canDeleteUsers()) {
      alert('You do not have permission to delete users.');
      return;
    }

    if (user.id === 1) {
      alert('The main administrator cannot be deleted.');
      return;
    }

    if (!confirm(
      `Are you sure you want to delete ${user.firstName} ${user.lastName}?`
    )) {
      return;
    }

    this.userStore.deleteUser(user.id);
  }

  // =========================================================
  // USER INITIALS
  // =========================================================

  getInitials(user: User): string {
    const first = user.firstName?.charAt(0).toUpperCase() ?? '';
    const last = user.lastName?.charAt(0).toUpperCase() ?? '';

    return `${first}${last}`;
  }
}
