
import {
  Component,
  computed,
  inject,
  signal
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
export class RolesPermissions {
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly userStore = inject(UserManagementService);

  // ROLES
  roles = computed(() => this.roleService.getRoles());

  selectedRoleId = signal<number>(1);

  selectedRole = computed(() =>
    this.roles().find(role => role.id === this.selectedRoleId()) ?? null
  );

  // PERMISSIONS
  allPermissions = this.roleService.getAllPermissions();

  selectedPermissionCodes = signal<string[]>([]);

  permissionModules = computed(() => [
    ...new Set(this.allPermissions.map(permission => permission.module))
  ]);

  // ROLE FORM
  showRoleModal = signal(false);
  isRoleEditMode = signal(false);
  editingRoleId = signal<number | null>(null);

  roleFormName = '';
  roleFormDescription = '';

  canManageRoles(): boolean {
    return this.permissionService.canAssignRoles();
  }

  isAdminRole(): boolean {
    return this.selectedRoleId() === 1;
  }

  constructor() {
    this.loadSelectedRolePermissions();
  }

  // SELECT ROLE
  selectRole(role: Role): void {
    this.selectedRoleId.set(role.id);
    this.loadSelectedRolePermissions();
  }

  private loadSelectedRolePermissions(): void {
    const role = this.selectedRole();

    this.selectedPermissionCodes.set(
      role ? role.permissions.map(permission => permission.code) : []
    );
  }

  // CREATE ROLE
  openCreateRole(): void {
    if (!this.canManageRoles()) {
      alert('You do not have permission to create roles.');
      return;
    }

    this.isRoleEditMode.set(false);
    this.editingRoleId.set(null);
    this.roleFormName = '';
    this.roleFormDescription = '';
    this.showRoleModal.set(true);
  }

  // EDIT ROLE
  openEditRole(): void {
    const role = this.selectedRole();

    if (!this.canManageRoles()) {
      alert('You do not have permission to edit roles.');
      return;
    }

    if (!role || role.id === 1 || role.name === 'Admin') {
      alert('The Admin role cannot be modified.');
      return;
    }

    this.isRoleEditMode.set(true);
    this.editingRoleId.set(role.id);
    this.roleFormName = role.name;
    this.roleFormDescription = role.description;
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
    this.showRoleModal.set(false);
    this.roleFormName = '';
    this.roleFormDescription = '';
    this.editingRoleId.set(null);
    this.isRoleEditMode.set(false);
  }

  saveRole(): void {
    if (!this.canManageRoles()) {
      alert('You do not have permission to manage roles.');
      return;
    }

    const name = this.roleFormName.trim();
    const description = this.roleFormDescription.trim();

    if (!name) {
      alert('Please enter the role name.');
      return;
    }

    if (name.toLowerCase() === 'admin') {
      alert('The name Admin is reserved for the protected administrator role.');
      return;
    }

    const duplicate = this.roles().some(role =>
      role.name.toLowerCase() === name.toLowerCase() &&
      role.id !== this.editingRoleId()
    );

    if (duplicate) {
      alert('A role with this name already exists.');
      return;
    }

    if (this.isRoleEditMode()) {
      const id = this.editingRoleId();

      if (id === null) {
        alert('No role was selected for editing.');
        return;
      }

      const confirmed = confirm(`Save changes to the role "${name}"?`);
      if (!confirmed) return;

      const success = this.roleService.updateRoleDetails(
        id,
        name,
        description
      );

      if (!success) {
        alert('Unable to update this role.');
        return;
      }

      this.userStore.refreshUserRoles();

      alert('Role updated successfully.');
      this.closeRoleModal();
      return;
    }

    const confirmed = confirm(`Create the new role "${name}"?`);
    if (!confirmed) return;

    this.roleService.addRole(name, description);

    const createdRole = this.roleService.getRoles().find(role =>
      role.name.toLowerCase() === name.toLowerCase()
    );

    if (!createdRole) {
      alert('Unable to create the role. Please try again.');
      return;
    }

    this.selectedRoleId.set(createdRole.id);
    this.loadSelectedRolePermissions();

    alert(`Role "${name}" created successfully.`);
    this.closeRoleModal();
  }

  // DELETE ROLE
  deleteSelectedRole(): void {
    if (!this.canManageRoles()) {
      alert('You do not have permission to delete roles.');
      return;
    }

    const role = this.selectedRole();

    if (!role) {
      alert('Please select a role.');
      return;
    }

    if (role.id === 1 || role.name === 'Admin') {
      alert('The Admin role cannot be deleted.');
      return;
    }

    const assignedUsers = this.userStore.getAssignedUserCount(role.id);

    if (assignedUsers > 0) {
      alert(
        `This role is assigned to ${assignedUsers} employee(s). ` +
        'Reassign those employees to another role before deleting it.'
      );
      return;
    }

    if (!confirm(`Are you sure you want to delete "${role.name}"?`)) {
      return;
    }

    const success = this.roleService.deleteRole(role.id, assignedUsers);

    if (!success) {
      alert('Unable to delete this role.');
      return;
    }

    this.selectedRoleId.set(1);
    this.loadSelectedRolePermissions();

    alert('Role deleted successfully.');
  }

  // PERMISSION MANAGEMENT
  getPermissionsByModule(module: string): Permission[] {
    return this.allPermissions.filter(
      permission => permission.module === module
    );
  }

  isPermissionSelected(permissionCode: string): boolean {
    return this.selectedPermissionCodes().includes(permissionCode);
  }

  togglePermission(permissionCode: string, checked: boolean): void {
    if (!this.canManageRoles()) {
      alert('You do not have permission to manage roles.');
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

  toggleModulePermissions(module: string, checked: boolean): void {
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

  savePermissions(): void {
    if (!this.canManageRoles()) {
      alert('You do not have permission to manage roles.');
      return;
    }

    const role = this.selectedRole();

    if (!role) {
      alert('Please select a role.');
      return;
    }

    if (role.id === 1) {
      alert('Admin permissions cannot be modified.');
      return;
    }

    if (!confirm(`Save permission changes for "${role.name}"?`)) {
      return;
    }

    const success = this.roleService.updateRolePermissions(
      role.id,
      this.selectedPermissionCodes()
    );

    if (success) {
      this.userStore.refreshUserRoles();
      this.loadSelectedRolePermissions();
      alert(`${role.name} permissions updated successfully.`);
    } else {
      alert('Unable to update role permissions.');
    }
  }

  resetPermissions(): void {
    this.loadSelectedRolePermissions();
  }

  getSelectedPermissionCount(): number {
    return this.selectedPermissionCodes().length;
  }

  getTotalPermissionCount(): number {
    return this.allPermissions.length;
  }
}
