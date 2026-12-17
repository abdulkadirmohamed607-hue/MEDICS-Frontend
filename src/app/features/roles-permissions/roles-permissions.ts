import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { Role } from '../../core/models/role';
import { Permission } from '../../core/models/permission';

import { RoleService } from '../../core/services/role.service';
import { PermissionService } from '../../core/services/permission.service';

@Component({
  selector: 'app-roles-permissions',
  standalone: true,
  imports: [
    CommonModule
  ],
  templateUrl: './roles-permissions.html',
  styleUrl: './roles-permissions.css'
})
export class RolesPermissions {

  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);

  // =========================================================
  // ROLES
  // =========================================================

  roles = computed(() => this.roleService.getRoles());

  selectedRoleId = signal<number>(1);

  selectedRole = computed(() =>
    this.roles().find(
      role => role.id === this.selectedRoleId()
    ) ?? null
  );

  // =========================================================
  // PERMISSIONS
  // =========================================================

  allPermissions = this.roleService.getAllPermissions();

  selectedPermissionCodes = signal<string[]>([]);

  permissionModules = computed(() => {
    const modules = [
      ...new Set(
        this.allPermissions.map(permission => permission.module)
      )
    ];

    return modules;
  });

  // =========================================================
  // PERMISSION ACCESS
  // =========================================================

  canManageRoles(): boolean {
    return this.permissionService.canAssignRoles();
  }

  isAdminRole(): boolean {
    return this.selectedRoleId() === 1;
  }

  // =========================================================
  // INITIALIZE
  // =========================================================

  constructor() {
    this.loadSelectedRolePermissions();
  }

  // =========================================================
  // SELECT ROLE
  // =========================================================

  selectRole(role: Role): void {
    this.selectedRoleId.set(role.id);
    this.loadSelectedRolePermissions();
  }

  // =========================================================
  // LOAD SELECTED ROLE PERMISSIONS
  // =========================================================

  private loadSelectedRolePermissions(): void {

    const role = this.selectedRole();

    if (!role) {
      this.selectedPermissionCodes.set([]);
      return;
    }

    this.selectedPermissionCodes.set(
      role.permissions.map(permission => permission.code)
    );
  }

  // =========================================================
  // GET PERMISSIONS BY MODULE
  // =========================================================

  getPermissionsByModule(module: string): Permission[] {

    return this.allPermissions.filter(
      permission => permission.module === module
    );
  }

  // =========================================================
  // CHECK PERMISSION
  // =========================================================

  isPermissionSelected(permissionCode: string): boolean {

    return this.selectedPermissionCodes().includes(
      permissionCode
    );
  }

  // =========================================================
  // TOGGLE PERMISSION
  // =========================================================

  togglePermission(
    permissionCode: string,
    checked: boolean
  ): void {

    if (!this.canManageRoles()) {
      alert('You do not have permission to manage roles.');
      return;
    }

    if (this.isAdminRole()) {
      return;
    }

    this.selectedPermissionCodes.update(current => {

      if (checked) {

        if (current.includes(permissionCode)) {
          return current;
        }

        return [...current, permissionCode];

      }

      return current.filter(
        code => code !== permissionCode
      );

    });
  }

  // =========================================================
  // CHECK ALL MODULE PERMISSIONS
  // =========================================================

  isModuleFullySelected(module: string): boolean {

    const permissions = this.getPermissionsByModule(module);

    return permissions.length > 0 &&
      permissions.every(permission =>
        this.isPermissionSelected(permission.code)
      );
  }

  // =========================================================
  // TOGGLE MODULE PERMISSIONS
  // =========================================================

  toggleModulePermissions(
    module: string,
    checked: boolean
  ): void {

    if (!this.canManageRoles() || this.isAdminRole()) {
      return;
    }

    const moduleCodes = this.getPermissionsByModule(module)
      .map(permission => permission.code);

    this.selectedPermissionCodes.update(current => {

      if (checked) {
        return [
          ...new Set([...current, ...moduleCodes])
        ];
      }

      return current.filter(
        code => !moduleCodes.includes(code)
      );

    });
  }

  // =========================================================
  // SAVE PERMISSIONS
  // =========================================================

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

    const confirmed = confirm(
      `Are you sure you want to save permission changes for ${role.name}?`
    );

    if (!confirmed) {
      return;
    }

    const success = this.roleService.updateRolePermissions(
      role.id,
      this.selectedPermissionCodes()
    );

    if (success) {
      alert(`${role.name} permissions updated successfully.`);
    } else {
      alert('Unable to update role permissions.');
    }

  }

  // =========================================================
  // RESET CHANGES
  // =========================================================

  resetPermissions(): void {

    this.loadSelectedRolePermissions();

  }

  // =========================================================
  // PERMISSION COUNT
  // =========================================================

  getSelectedPermissionCount(): number {
    return this.selectedPermissionCodes().length;
  }

  getTotalPermissionCount(): number {
    return this.allPermissions.length;
  }

}