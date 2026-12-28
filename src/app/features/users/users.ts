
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
import { TopbarComponent } from '../../shared/components/topbar/topbar';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TopbarComponent
  ],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class Users {

  private readonly permissionService = inject(PermissionService);
  private readonly roleService = inject(RoleService);
  private readonly userStore = inject(UserManagementService);

  // =========================================================
  // DATA
  // =========================================================

  users = this.userStore.users;
  loading = this.userStore.loading;
  rolesLoading = this.roleService.loading;

  roles = computed(() => this.roleService.getRoles());

  searchTerm = signal('');

  filteredUsers = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();

    if (!search) {
      return this.users();
    }

    return this.users().filter(user => {
      const fullName =
        `${user.firstName} ${user.lastName}`.toLowerCase();

      const username = (user.username ?? '').toLowerCase();
      const email = (user.email ?? '').toLowerCase();
      const roleName = (user.role?.name ?? '').toLowerCase();

      return (
        fullName.includes(search) ||
        username.includes(search) ||
        email.includes(search) ||
        roleName.includes(search)
      );
    });
  });

  // =========================================================
  // MODAL AND FORM
  // =========================================================

  showUserModal = signal(false);
  isEditMode = signal(false);
  selectedUserId = signal<number | null>(null);

  formUsername = '';
  formFirstName = '';
  formLastName = '';
  formEmail = '';
  formPassword = '';
  formConfirmPassword = '';
  formRoleId: number | null = null;
  formStatus = true;

  saving = signal(false);

  // =========================================================
  // NOTIFICATIONS
  // =========================================================

  notification = signal('');
  notificationType = signal<'success' | 'error' | 'warning'>('success');

  private notificationTimeout?: ReturnType<typeof setTimeout>;

  showNotification(
    message: string,
    type: 'success' | 'error' | 'warning' = 'success'
  ): void {
    this.notification.set(message);
    this.notificationType.set(type);

    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
    }

    this.notificationTimeout = setTimeout(() => {
      this.notification.set('');
    }, 5000);
  }

  // =========================================================
  // PERMISSIONS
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
  // ROLES FROM DATABASE
  // =========================================================

  getRoles(): Role[] {
    return this.roleService.getRoles();
  }

  getRoleName(roleId: number | null): string {
    if (roleId === null) {
      return 'Not Assigned';
    }

    return this.getRoles().find(role => role.id === roleId)?.name
      ?? 'Not Assigned';
  }

  // =========================================================
  // REFRESH DATA
  // =========================================================

  async refreshUsers(): Promise<void> {
    await this.userStore.loadUsers();
    await this.roleService.loadRolesFromApi();
  }

  // =========================================================
  // OPEN ADD USER
  // =========================================================

  openAddUser(): void {
    if (!this.canCreateUsers()) {
      this.showNotification(
        'You do not have permission to create users.',
        'error'
      );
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
      this.showNotification(
        'You do not have permission to edit users.',
        'error'
      );
      return;
    }

    this.isEditMode.set(true);
    this.selectedUserId.set(user.id);

    this.formUsername = user.username ?? '';
    this.formFirstName = user.firstName;
    this.formLastName = user.lastName;
    this.formEmail = user.email;
    this.formRoleId = user.role?.id ?? null;
    this.formStatus = user.isActive;

    this.formPassword = '';
    this.formConfirmPassword = '';

    this.showUserModal.set(true);
  }

  // =========================================================
  // CLOSE MODAL
  // =========================================================

  closeModal(): void {
    if (this.saving()) {
      return;
    }

    this.showUserModal.set(false);
    this.resetForm();

    this.selectedUserId.set(null);
    this.isEditMode.set(false);
  }

  // =========================================================
  // RESET FORM
  // =========================================================

  resetForm(): void {
    this.formUsername = '';
    this.formFirstName = '';
    this.formLastName = '';
    this.formEmail = '';
    this.formPassword = '';
    this.formConfirmPassword = '';
    this.formRoleId = null;
    this.formStatus = true;
  }

  // =========================================================
  // VALIDATE FORM
  // =========================================================

  private validateUserForm(): boolean {
    const username = this.formUsername.trim();
    const firstName = this.formFirstName.trim();
    const lastName = this.formLastName.trim();
    const email = this.formEmail.trim().toLowerCase();

    if (!username) {
      this.showNotification('Please enter username.', 'warning');
      return false;
    }

    if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
      this.showNotification(
        'Username may contain letters, numbers, dots, underscores and hyphens only.',
        'warning'
      );
      return false;
    }

    if (!firstName) {
      this.showNotification('Please enter first name.', 'warning');
      return false;
    }

    if (!lastName) {
      this.showNotification('Please enter last name.', 'warning');
      return false;
    }

    if (!email) {
      this.showNotification('Please enter email.', 'warning');
      return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      this.showNotification(
        'Please enter a valid email address.',
        'warning'
      );
      return false;
    }

    const duplicateEmail = this.users().some(user =>
      user.email.toLowerCase() === email &&
      user.id !== this.selectedUserId()
    );

    if (duplicateEmail) {
      this.showNotification(
        'A user with this email address already exists.',
        'warning'
      );
      return false;
    }

    const duplicateUsername = this.users().some(user =>
      (user.username ?? '').toLowerCase() === username.toLowerCase() &&
      user.id !== this.selectedUserId()
    );

    if (duplicateUsername) {
      this.showNotification(
        'This username is already in use.',
        'warning'
      );
      return false;
    }

    if (!this.isEditMode()) {
      if (!this.formPassword) {
        this.showNotification('Please enter password.', 'warning');
        return false;
      }

      if (this.formPassword.length < 8) {
        this.showNotification(
          'Password must contain at least 8 characters.',
          'warning'
        );
        return false;
      }

      if (this.formPassword !== this.formConfirmPassword) {
        this.showNotification(
          'Password and confirm password do not match.',
          'warning'
        );
        return false;
      }
    }

    if (
      this.canAssignRoles() &&
      this.formRoleId !== null &&
      !this.getRoles().some(role => role.id === this.formRoleId)
    ) {
      this.showNotification('Please select a valid role.', 'warning');
      return false;
    }

    return true;
  }

  // =========================================================
  // SAVE USER
  // =========================================================

  async saveUser(): Promise<void> {
    if (this.saving() || !this.validateUserForm()) {
      return;
    }

    this.saving.set(true);

    try {
      const email = this.formEmail.trim().toLowerCase();

      // -----------------------------------------------------
      // UPDATE EXISTING USER
      // -----------------------------------------------------

      if (this.isEditMode()) {
        const id = this.selectedUserId();

        if (id === null) {
          this.showNotification('No user was selected.', 'error');
          return;
        }

        const existingUser = this.userStore.getUserById(id);

        if (!existingUser) {
          this.showNotification(
            'The selected user could not be found.',
            'error'
          );
          return;
        }

        const oldRoleId = existingUser.role?.id ?? null;
        const newRoleId = this.canAssignRoles()
          ? this.formRoleId
          : oldRoleId;

        const roleChanged = oldRoleId !== newRoleId;

        if (roleChanged && !this.canAssignRoles()) {
          this.showNotification(
            'You do not have permission to change user roles.',
            'error'
          );
          return;
        }

        const updatedUser: User = {
          ...existingUser,
          username: this.formUsername.trim(),
          firstName: this.formFirstName.trim(),
          lastName: this.formLastName.trim(),
          email,
          isActive: this.formStatus
        };

        await this.userStore.updateUser(
          updatedUser,
          roleChanged && newRoleId !== null
            ? newRoleId
            : undefined
        );

        await this.userStore.loadUsers();

        this.closeModal();

        this.showNotification(
          'User updated successfully.',
          'success'
        );

        return;
      }

      // -----------------------------------------------------
      // CREATE NEW USER
      // -----------------------------------------------------

      if (!this.canCreateUsers()) {
        this.showNotification(
          'You do not have permission to create users.',
          'error'
        );
        return;
      }

      const payload = {
        username: this.formUsername.trim(),
        email,
        first_name: this.formFirstName.trim(),
        last_name: this.formLastName.trim(),
        password: this.formPassword
      };

      // If user cannot assign roles, create without assigning one.
      const roleId = this.canAssignRoles()
        ? this.formRoleId ?? undefined
        : undefined;

      await this.userStore.addUser(payload, roleId);

      await this.userStore.loadUsers();

      this.closeModal();

      this.showNotification(
        'User created successfully.',
        'success'
      );

    } catch (error: any) {
      console.error('User save failed:', error);

      const backendMessage =
        error?.error?.username?.[0] ??
        error?.error?.email?.[0] ??
        error?.error?.password?.[0] ??
        error?.error?.detail ??
        error?.error?.message;

      this.showNotification(
        backendMessage ??
        'Unable to save user. Please check your permissions and try again.',
        'error'
      );

    } finally {
      this.saving.set(false);
    }
  }

  // =========================================================
  // TOGGLE USER STATUS
  // =========================================================

  async toggleUserStatus(user: User): Promise<void> {
    if (!this.canChangeUserStatus()) {
      this.showNotification(
        'You do not have permission to change user status.',
        'error'
      );
      return;
    }

    const action = user.isActive ? 'deactivate' : 'activate';

    if (!window.confirm(
      `Are you sure you want to ${action} ${user.firstName} ${user.lastName}?`
    )) {
      return;
    }

    try {
      await this.userStore.updateUser({
        ...user,
        isActive: !user.isActive
      });

      await this.userStore.loadUsers();

      this.showNotification(
        `User ${action}d successfully.`,
        'success'
      );

    } catch (error: any) {
      console.error('User status update failed:', error);

      this.showNotification(
        error?.error?.detail ??
        'Unable to change user status.',
        'error'
      );
    }
  }

  // =========================================================
  // DELETE USER
  // =========================================================

  async deleteUser(user: User): Promise<void> {
    if (!this.canDeleteUsers()) {
      this.showNotification(
        'You do not have permission to delete users.',
        'error'
      );
      return;
    }

    if (!window.confirm(
      `Are you sure you want to delete ${user.firstName} ${user.lastName}?`
    )) {
      return;
    }

    try {
      await this.userStore.deleteUser(user.id);

      this.showNotification(
        'User deleted successfully.',
        'success'
      );

    } catch (error: any) {
      console.error('User deletion failed:', error);

      this.showNotification(
        error?.error?.detail ??
        'Unable to delete user.',
        'error'
      );
    }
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
