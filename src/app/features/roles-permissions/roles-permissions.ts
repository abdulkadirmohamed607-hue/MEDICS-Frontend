
import {
  Component,
  computed,
  inject,
  signal,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Role } from '../../core/models/role';
import { Permission } from '../../core/models/permission';

import { RoleService } from '../../core/services/role.service';
import { PermissionService } from '../../core/services/permission.service';
import { UserManagementService } from '../../core/services/user-management.service';

@Component({
  selector: 'app-roles-permissions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './roles-permissions.html',
  styleUrl: './roles-permissions.css'
})
export class RolesPermissions implements OnInit {

  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly userStore = inject(UserManagementService);

  // =====================================================
  // STATUS / NOTIFICATIONS
  // =====================================================

  loading = signal(false);
  saving = signal(false);

  message = signal('');
  messageType = signal<'success' | 'error'>('success');

  private permissionList = signal<Permission[]>([]);

  get allPermissions(): Permission[] {
    return this.permissionList();
  }

  // =====================================================
  // ROLES
  // =====================================================

  roles = computed(() => this.roleService.getRoles());

  selectedRoleId = signal<number>(1);

  selectedRole = computed(() =>
    this.roles().find(role => role.id === this.selectedRoleId()) ?? null
  );

  // =====================================================
  // PERMISSIONS
  // =====================================================

  selectedPermissionCodes = signal<string[]>([]);

  permissionModules = computed(() => [
    ...new Set(
      this.permissionList().map(permission => permission.module)
    )
  ]);

  // =====================================================
  // ROLE FORM
  // =====================================================

  showRoleModal = signal(false);
  isRoleEditMode = signal(false);
  editingRoleId = signal<number | null>(null);

  roleFormName = '';
  roleFormDescription = '';

  // =====================================================
  // INITIALIZATION
  // =====================================================

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    this.clearMessage();

    try {
      await this.roleService.loadRolesFromApi();

      this.permissionList.set(
        this.roleService.getAllPermissions()
      );

      const availableRoles = this.roleService.getRoles();

      if (availableRoles.length > 0) {
        const adminRole = availableRoles.find(
          role => role.name.toLowerCase() === 'admin'
        );

        const initialRole = adminRole ?? availableRoles[0];

        this.selectedRoleId.set(initialRole.id);
        this.loadSelectedRolePermissions();
      } else {
        this.selectedRoleId.set(0);
        this.selectedPermissionCodes.set([]);
      }

    } catch (error) {
      console.error('Failed to load roles and permissions:', error);

      this.showMessage(
        'Unable to load roles and permissions. Please try again.',
        'error'
      );
    } finally {
      this.loading.set(false);
    }
  }

  // =====================================================
  // MESSAGE HANDLING
  // =====================================================

  private showMessage(
    text: string,
    type: 'success' | 'error' = 'success'
  ): void {
    this.message.set(text);
    this.messageType.set(type);
  }

  private clearMessage(): void {
    this.message.set('');
  }

  // =====================================================
  // PERMISSION CHECKS
  // =====================================================

  canManageRoles(): boolean {
    return this.permissionService.canManageRoles();
  }

  isAdminRole(): boolean {
    const role = this.selectedRole();

    return role?.name?.toLowerCase() === 'admin';
  }

  // =====================================================
  // SELECT ROLE
  // =====================================================

  selectRole(role: Role): void {
    this.selectedRoleId.set(role.id);
    this.clearMessage();
    this.loadSelectedRolePermissions();
  }

  private loadSelectedRolePermissions(): void {
    const role = this.selectedRole();

    this.selectedPermissionCodes.set(
      role
        ? role.permissions.map(permission => permission.code)
        : []
    );
  }

  // =====================================================
  // CREATE ROLE
  // =====================================================

  openCreateRole(): void {
    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to create roles.',
        'error'
      );
      return;
    }

    this.clearMessage();
    this.isRoleEditMode.set(false);
    this.editingRoleId.set(null);

    this.roleFormName = '';
    this.roleFormDescription = '';

    this.showRoleModal.set(true);
  }

  // =====================================================
  // EDIT ROLE
  // =====================================================

  openEditRole(): void {
    const role = this.selectedRole();

    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to edit roles.',
        'error'
      );
      return;
    }

    if (!role) {
      this.showMessage('Please select a role.', 'error');
      return;
    }

    if (role.name.toLowerCase() === 'admin') {
      this.showMessage(
        'The Admin role cannot be modified.',
        'error'
      );
      return;
    }

    this.clearMessage();

    this.isRoleEditMode.set(true);
    this.editingRoleId.set(role.id);

    this.roleFormName = role.name;
    this.roleFormDescription = role.description;

    this.showRoleModal.set(true);
  }

  // =====================================================
  // CLOSE ROLE MODAL
  // =====================================================

  closeRoleModal(): void {
    this.showRoleModal.set(false);

    this.roleFormName = '';
    this.roleFormDescription = '';

    this.editingRoleId.set(null);
    this.isRoleEditMode.set(false);
  }

  // =====================================================
  // SAVE ROLE
  // =====================================================

  async saveRole(): Promise<void> {
    if (this.saving()) return;

    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to manage roles.',
        'error'
      );
      return;
    }

    const name = this.roleFormName.trim();
    const description = this.roleFormDescription.trim();

    if (!name) {
      this.showMessage('Please enter the role name.', 'error');
      return;
    }

    if (name.toLowerCase() === 'admin') {
      this.showMessage(
        'The name Admin is reserved for the protected administrator role.',
        'error'
      );
      return;
    }

    const duplicate = this.roles().some(role =>
      role.name.toLowerCase() === name.toLowerCase() &&
      role.id !== this.editingRoleId()
    );

    if (duplicate) {
      this.showMessage(
        'A role with this name already exists.',
        'error'
      );
      return;
    }

    if (this.isRoleEditMode()) {
      const id = this.editingRoleId();

      if (id === null) {
        this.showMessage(
          'No role was selected for editing.',
          'error'
        );
        return;
      }

      const confirmed = window.confirm(
        `Save changes to the role "${name}"?`
      );

      if (!confirmed) return;

      this.saving.set(true);
      this.clearMessage();

      try {
        const success = await this.roleService.updateRoleDetails(
          id,
          name,
          description
        );

        if (!success) {
          this.showMessage('Unable to update this role.', 'error');
          return;
        }

        await this.roleService.loadRolesFromApi();

        this.userStore.refreshUserRoles();

        this.selectedRoleId.set(id);
        this.loadSelectedRolePermissions();

        this.closeRoleModal();

        this.showMessage(
          `Role "${name}" updated successfully.`,
          'success'
        );

      } catch (error) {
        console.error('Role update failed:', error);

        this.showMessage(
          'An error occurred while updating the role.',
          'error'
        );
      } finally {
        this.saving.set(false);
      }

      return;
    }

    const confirmed = window.confirm(
      `Create the new role "${name}"?`
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.clearMessage();

    try {
      const success = await this.roleService.addRole(
        name,
        description
      );

      if (!success) {
        this.showMessage(
          'Unable to create the role. Please try again.',
          'error'
        );
        return;
      }

      await this.roleService.loadRolesFromApi();

      const createdRole = this.roleService.getRoles().find(role =>
        role.name.toLowerCase() === name.toLowerCase()
      );

      if (createdRole) {
        this.selectedRoleId.set(createdRole.id);
        this.loadSelectedRolePermissions();
      }

      this.closeRoleModal();

      this.showMessage(
        `Role "${name}" created successfully.`,
        'success'
      );

    } catch (error) {
      console.error('Role creation failed:', error);

      this.showMessage(
        'An error occurred while creating the role.',
        'error'
      );
    } finally {
      this.saving.set(false);
    }
  }

  // =====================================================
  // DELETE ROLE
  // =====================================================

  async deleteSelectedRole(): Promise<void> {
    if (this.saving()) return;

    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to delete roles.',
        'error'
      );
      return;
    }

    const role = this.selectedRole();

    if (!role) {
      this.showMessage('Please select a role.', 'error');
      return;
    }

    if (role.name.toLowerCase() === 'admin') {
      this.showMessage(
        'The Admin role cannot be deleted.',
        'error'
      );
      return;
    }

    const assignedUsers = this.userStore.getAssignedUserCount(role.id);

    if (assignedUsers > 0) {
      this.showMessage(
        `This role is assigned to ${assignedUsers} employee(s). Reassign those employees to another role before deleting it.`,
        'error'
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${role.name}"?`
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.clearMessage();

    try {
      const success = await this.roleService.deleteRole(
        role.id,
        assignedUsers
      );

      if (!success) {
        this.showMessage(
          'Unable to delete this role.',
          'error'
        );
        return;
      }

      await this.roleService.loadRolesFromApi();

      const remainingRoles = this.roleService.getRoles();

      if (remainingRoles.length > 0) {
        const adminRole = remainingRoles.find(
          item => item.name.toLowerCase() === 'admin'
        );

        this.selectedRoleId.set(
          adminRole?.id ?? remainingRoles[0].id
        );
      } else {
        this.selectedRoleId.set(0);
      }

      this.loadSelectedRolePermissions();

      this.showMessage(
        `Role "${role.name}" deleted successfully.`,
        'success'
      );

    } catch (error) {
      console.error('Role deletion failed:', error);

      this.showMessage(
        'An error occurred while deleting the role.',
        'error'
      );
    } finally {
      this.saving.set(false);
    }
  }

  // =====================================================
  // PERMISSION MANAGEMENT
  // =====================================================

  getPermissionsByModule(module: string): Permission[] {
    return this.allPermissions.filter(
      permission => permission.module === module
    );
  }

  isPermissionSelected(permissionCode: string): boolean {
    return this.selectedPermissionCodes().includes(permissionCode);
  }

  togglePermission(
    permissionCode: string,
    checked: boolean
  ): void {
    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to manage roles.',
        'error'
      );
      return;
    }

    if (this.isAdminRole()) return;

    this.selectedPermissionCodes.update(current => {
      if (checked) {
        return current.includes(permissionCode)
          ? current
          : [...current, permissionCode];
      }

      return current.filter(code => code !== permissionCode);
    });
  }

  isModuleFullySelected(module: string): boolean {
    const permissions = this.getPermissionsByModule(module);

    return permissions.length > 0 &&
      permissions.every(permission =>
        this.isPermissionSelected(permission.code)
      );
  }

  toggleModulePermissions(
    module: string,
    checked: boolean
  ): void {
    if (!this.canManageRoles() || this.isAdminRole()) return;

    const moduleCodes = this.getPermissionsByModule(module)
      .map(permission => permission.code);

    this.selectedPermissionCodes.update(current => {
      if (checked) {
        return [...new Set([...current, ...moduleCodes])];
      }

      return current.filter(code => !moduleCodes.includes(code));
    });
  }

  // =====================================================
  // SAVE PERMISSIONS
  // =====================================================

  async savePermissions(): Promise<void> {
    if (this.saving()) return;

    if (!this.canManageRoles()) {
      this.showMessage(
        'You do not have permission to manage roles.',
        'error'
      );
      return;
    }

    const role = this.selectedRole();

    if (!role) {
      this.showMessage('Please select a role.', 'error');
      return;
    }

    if (role.name.toLowerCase() === 'admin') {
      this.showMessage(
        'Admin permissions cannot be modified.',
        'error'
      );
      return;
    }

    const confirmed = window.confirm(
      `Save permission changes for "${role.name}"?`
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.clearMessage();

    try {
      const success = await this.roleService.updateRolePermissions(
        role.id,
        this.selectedPermissionCodes()
      );

      if (success) {
        await this.roleService.loadRolesFromApi();

        this.userStore.refreshUserRoles();

        this.loadSelectedRolePermissions();

        this.showMessage(
          `${role.name} permissions updated successfully.`,
          'success'
        );
      } else {
        this.showMessage(
          'Unable to update role permissions.',
          'error'
        );
      }

    } catch (error) {
      console.error('Permission update failed:', error);

      this.showMessage(
        'An error occurred while updating permissions.',
        'error'
      );
    } finally {
      this.saving.set(false);
    }
  }

  // =====================================================
  // RESET PERMISSIONS
  // =====================================================

  resetPermissions(): void {
    this.loadSelectedRolePermissions();
    this.clearMessage();
  }

  // =====================================================
  // COUNTS
  // =====================================================

  getSelectedPermissionCount(): number {
    return this.selectedPermissionCodes().length;
  }

  getTotalPermissionCount(): number {
    return this.allPermissions.length;
  }
}
