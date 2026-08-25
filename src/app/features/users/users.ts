import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { User }
  from '../../core/models/user';

import { Role }
  from '../../core/models/role';

import { Permission }
  from '../../core/models/permission';

import { PermissionService }
  from '../../core/services/permission.service';

import { RoleService }
  from '../../core/services/role.service';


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

  private readonly permissionService =
    inject(PermissionService);

  private readonly roleService =
    inject(RoleService);


  // =========================================================
  // SEARCH
  // =========================================================

  searchTerm =
    signal('');


  // =========================================================
  // USER MODAL
  // =========================================================

  showUserModal =
    signal(false);


  // =========================================================
  // PERMISSION MODAL
  // =========================================================

  showPermissionModal =
    signal(false);


  // =========================================================
  // EDIT MODE
  // =========================================================

  isEditMode =
    signal(false);


  // =========================================================
  // SELECTED USER
  // =========================================================

  selectedUserId =
    signal<number | null>(null);


  // =========================================================
  // SELECTED PERMISSION USER
  // =========================================================

  selectedPermissionUser =
    signal<User | null>(null);


  // =========================================================
  // SELECTED PERMISSIONS
  // =========================================================

  selectedPermissionCodes =
    signal<Set<string>>(
      new Set<string>()
    );


  // =========================================================
  // FORM
  // =========================================================

  formFirstName = '';

  formLastName = '';

  formEmail = '';

  formRole:
    'Admin'
    | 'Manager'
    | 'Dispenser' =
    'Dispenser';

  formStatus = true;


  // =========================================================
  // NEXT USER ID
  // =========================================================

  private nextUserId = 4;


  // =========================================================
  // USERS
  // =========================================================

  users =
    signal<User[]>([

      {
        id: 1,

        firstName:
          'System',

        lastName:
          'Administrator',

        email:
          'admin@medics.com',

        role:
          this.getRole('Admin'),

        permissions:
          [],

        isActive:
          true

      },

      {
        id: 2,

        firstName:
          'John',

        lastName:
          'Manager',

        email:
          'manager@medics.com',

        role:
          this.getRole('Manager'),

        permissions:
          [],

        isActive:
          true

      },

      {
        id: 3,

        firstName:
          'Asha',

        lastName:
          'Dispenser',

        email:
          'dispenser@medics.com',

        role:
          this.getRole('Dispenser'),

        permissions:
          [],

        isActive:
          true

      }

    ]);


  // =========================================================
  // FILTERED USERS
  // =========================================================

  filteredUsers =
    computed(() => {

      const search =
        this.searchTerm()
          .trim()
          .toLowerCase();


      if (!search) {

        return this.users();

      }


      return this.users()
        .filter(user => {

          const fullName =
            `${user.firstName} ${user.lastName}`
              .toLowerCase();


          return (

            fullName.includes(search)

            ||

            user.email
              .toLowerCase()
              .includes(search)

            ||

            user.role.name
              .toLowerCase()
              .includes(search)

          );

        });

    });


  // =========================================================
  // PERMISSION CHECK
  // =========================================================

  hasPermission(
    permission: string
  ): boolean {

    return this.permissionService
      .hasPermission(permission);

  }


  // =========================================================
  // ROLE CHECK
  // =========================================================

  isAdmin(): boolean {

    return this.permissionService
      .isAdmin();

  }


  isManager(): boolean {

    return this.permissionService
      .isManager();

  }


  isDispenser(): boolean {

    return this.permissionService
      .isDispenser();

  }


  // =========================================================
  // USER PERMISSIONS
  // =========================================================

  canViewUsers(): boolean {

    return this.permissionService
      .canViewUsers();

  }


  canCreateUsers(): boolean {

    return this.permissionService
      .canCreateUsers();

  }


  canEditUsers(): boolean {

    return this.permissionService
      .canEditUsers();

  }


  canAssignRoles(): boolean {

    return this.permissionService
      .canAssignRoles();

  }


  canChangeUserStatus(): boolean {

    return this.permissionService
      .canChangeUserStatus();

  }


  canDeleteUsers(): boolean {

    return this.permissionService
      .canDeleteUsers();

  }


  // =========================================================
  // GET ROLES
  // =========================================================

  getRoles(): Role[] {

    return this.roleService
      .getRoles();

  }


  // =========================================================
  // GET ALL PERMISSIONS
  // =========================================================

  getAllPermissions():
    Permission[] {

    return this.roleService
      .getAllPermissions();

  }


  // =========================================================
  // GROUP PERMISSIONS BY MODULE
  // =========================================================

  getPermissionsByModule(
    module: string
  ): Permission[] {

    return this.getAllPermissions()
      .filter(
        permission =>
          permission.module === module
      );

  }


  // =========================================================
  // GET MODULES
  // =========================================================

  getPermissionModules():
    string[] {

    const modules =
      this.getAllPermissions()
        .map(
          permission =>
            permission.module
        );


    return [
      ...new Set(modules)
    ];

  }


  // =========================================================
  // GET ROLE
  // =========================================================

  getRole(
    roleName:
      'Admin'
      | 'Manager'
      | 'Dispenser'
  ): Role {

    const role =
      this.roleService
        .getRoleByName(roleName);


    if (!role) {

      throw new Error(
        `Role "${roleName}" was not found.`
      );

    }


    return role;

  }


  // =========================================================
  // OPEN ADD USER
  // =========================================================

  openAddUser(): void {

    if (!this.canCreateUsers()) {

      alert(
        'You do not have permission to create users.'
      );

      return;

    }


    this.isEditMode
      .set(false);


    this.selectedUserId
      .set(null);


    this.resetForm();


    this.showUserModal
      .set(true);

  }


  // =========================================================
  // OPEN EDIT USER
  // =========================================================

  openEditUser(
    user: User
  ): void {

    if (!this.canEditUsers()) {

      alert(
        'You do not have permission to edit users.'
      );

      return;

    }


    this.isEditMode
      .set(true);


    this.selectedUserId
      .set(user.id);


    this.formFirstName =
      user.firstName;


    this.formLastName =
      user.lastName;


    this.formEmail =
      user.email;


    this.formRole =
      user.role.name;


    this.formStatus =
      user.isActive;


    this.showUserModal
      .set(true);

  }


  // =========================================================
  // CLOSE USER MODAL
  // =========================================================

  closeModal(): void {

    this.showUserModal
      .set(false);


    this.resetForm();

  }


  // =========================================================
  // RESET FORM
  // =========================================================

  resetForm(): void {

    this.formFirstName =
      '';

    this.formLastName =
      '';

    this.formEmail =
      '';

    this.formRole =
      'Dispenser';

    this.formStatus =
      true;

  }


  // =========================================================
  // SAVE USER
  // =========================================================

  saveUser(): void {

    if (!this.formFirstName.trim()) {

      alert(
        'Please enter first name.'
      );

      return;

    }


    if (!this.formLastName.trim()) {

      alert(
        'Please enter last name.'
      );

      return;

    }


    if (!this.formEmail.trim()) {

      alert(
        'Please enter email.'
      );

      return;

    }


    // =======================================================
    // EDIT USER
    // =======================================================

    if (this.isEditMode()) {

      const id =
        this.selectedUserId();


      if (id === null) {

        return;

      }


      const existingUser =
        this.users()
          .find(
            user =>
              user.id === id
          );


      if (!existingUser) {

        return;

      }


      const roleChanged =
        existingUser.role.name !==
        this.formRole;


      if (roleChanged) {

        if (!this.canAssignRoles()) {

          alert(
            'Only authorized users can change roles.'
          );

          return;

        }


        if (
          existingUser.id === 1
          &&
          this.formRole !== 'Admin'
        ) {

          alert(
            'The main system administrator must remain Admin.'
          );

          return;

        }


        const confirmed =
          confirm(
            `Change ${existingUser.firstName} ${existingUser.lastName}'s role from ${existingUser.role.name} to ${this.formRole}?`
          );


        if (!confirmed) {

          return;

        }

      }


      this.users.update(
        users =>

          users.map(user => {

            if (
              user.id !== id
            ) {

              return user;

            }


            return {

              ...user,

              firstName:
                this.formFirstName.trim(),

              lastName:
                this.formLastName.trim(),

              email:
                this.formEmail.trim(),

              isActive:
                this.formStatus,

              role:
                this.getRole(
                  this.formRole
                )

            };

          })

      );

    }


    // =======================================================
    // CREATE USER
    // =======================================================

    else {

      if (!this.canCreateUsers()) {

        alert(
          'You do not have permission to create users.'
        );

        return;

      }


      if (!this.canAssignRoles()) {

        this.formRole =
          'Dispenser';

      }


      const newUser: User = {

        id:
          this.nextUserId++,

        firstName:
          this.formFirstName.trim(),

        lastName:
          this.formLastName.trim(),

        email:
          this.formEmail.trim(),

        role:
          this.getRole(
            this.formRole
          ),

        permissions:
          [],

        isActive:
          this.formStatus

      };


      this.users.update(
        users => [
          ...users,
          newUser
        ]
      );

    }


    this.closeModal();

  }


  // =========================================================
  // OPEN PERMISSION MODAL
  // =========================================================

  openPermissionModal(
    user: User
  ): void {

    // -------------------------------------------------------
    // ONLY ADMIN
    // -------------------------------------------------------

    if (!this.isAdmin()) {

      alert(
        'Only the Administrator can manage user permissions.'
      );

      return;

    }


    // -------------------------------------------------------
    // MAIN ADMIN
    // -------------------------------------------------------

    if (user.id === 1) {

      alert(
        'The main system administrator already has all permissions.'
      );

      return;

    }


    this.selectedPermissionUser
      .set(user);


    // -------------------------------------------------------
    // START WITH ROLE PERMISSIONS
    // + MANUAL PERMISSIONS
    // -------------------------------------------------------

    const rolePermissionCodes =
      user.role.permissions
        .map(
          permission =>
            permission.code
        );


    const manualPermissionCodes =
      user.permissions?.map(
        permission =>
          permission.code
      ) ?? [];


    const combinedCodes =
      new Set<string>([
        ...rolePermissionCodes,
        ...manualPermissionCodes
      ]);


    this.selectedPermissionCodes
      .set(combinedCodes);


    this.showPermissionModal
      .set(true);

  }


  // =========================================================
  // CLOSE PERMISSION MODAL
  // =========================================================

  closePermissionModal(): void {

    this.showPermissionModal
      .set(false);


    this.selectedPermissionUser
      .set(null);


    this.selectedPermissionCodes
      .set(
        new Set<string>()
      );

  }


  // =========================================================
  // CHECK PERMISSION
  // =========================================================

  isPermissionSelected(
    permissionCode: string
  ): boolean {

    return this.selectedPermissionCodes()
      .has(permissionCode);

  }


  // =========================================================
  // TOGGLE PERMISSION
  // =========================================================

  togglePermission(
    permission: Permission
  ): void {

    if (!this.isAdmin()) {

      return;

    }


    const codes =
      new Set(
        this.selectedPermissionCodes()
      );


    if (
      codes.has(
        permission.code
      )
    ) {

      codes.delete(
        permission.code
      );

    } else {

      codes.add(
        permission.code
      );

    }


    this.selectedPermissionCodes
      .set(codes);

  }


  // =========================================================
  // SELECT ALL MODULE PERMISSIONS
  // =========================================================

  selectModulePermissions(
    module: string
  ): void {

    const codes =
      new Set(
        this.selectedPermissionCodes()
      );


    const permissions =
      this.getPermissionsByModule(
        module
      );


    permissions.forEach(
      permission =>
        codes.add(
          permission.code
        )
    );


    this.selectedPermissionCodes
      .set(codes);

  }


  // =========================================================
  // CLEAR MODULE PERMISSIONS
  // =========================================================

  clearModulePermissions(
    module: string
  ): void {

    const codes =
      new Set(
        this.selectedPermissionCodes()
      );


    const permissions =
      this.getPermissionsByModule(
        module
      );


    permissions.forEach(
      permission =>
        codes.delete(
          permission.code
        )
    );


    this.selectedPermissionCodes
      .set(codes);

  }


  // =========================================================
  // SAVE MANUAL PERMISSIONS
  // =========================================================

  savePermissions(): void {

    if (!this.isAdmin()) {

      alert(
        'Only the Administrator can change user permissions.'
      );

      return;

    }


    const user =
      this.selectedPermissionUser();


    if (!user) {

      return;

    }


    if (user.id === 1) {

      alert(
        'The main system administrator cannot be modified.'
      );

      return;

    }


    const selectedCodes =
      this.selectedPermissionCodes();


    const permissions =
      this.getAllPermissions()
        .filter(
          permission =>
            selectedCodes.has(
              permission.code
            )
        );


    // -------------------------------------------------------
    // SAVE ONLY MANUAL PERMISSIONS
    //
    // Role permissions are inherited automatically.
    // Therefore we only store permissions that are NOT
    // already provided by the user's role.
    // -------------------------------------------------------

    const roleCodes =
      new Set(
        user.role.permissions.map(
          permission =>
            permission.code
        )
      );


    const manualPermissions =
      permissions.filter(
        permission =>
          !roleCodes.has(
            permission.code
          )
      );


    this.users.update(
      users =>

        users.map(item => {

          if (
            item.id !== user.id
          ) {

            return item;

          }


          return {

            ...item,

            permissions:
              manualPermissions

          };

        })

    );


    // -------------------------------------------------------
    // UPDATE SELECTED USER
    // -------------------------------------------------------

    const updatedUser: User = {

      ...user,

      permissions:
        manualPermissions

    };


    this.selectedPermissionUser
      .set(updatedUser);


    alert(
      `Permissions for ${user.firstName} ${user.lastName} have been updated successfully.`
    );


    this.closePermissionModal();

  }


  // =========================================================
  // GET EFFECTIVE PERMISSIONS FOR USER
  // =========================================================

  getUserPermissions(
    user: User
  ): Permission[] {

    const rolePermissions =
      user.role.permissions;


    const manualPermissions =
      user.permissions ?? [];


    const all =
      new Map<string, Permission>();


    rolePermissions.forEach(
      permission =>
        all.set(
          permission.code,
          permission
        )
    );


    manualPermissions.forEach(
      permission =>
        all.set(
          permission.code,
          permission
        )
    );


    return Array.from(
      all.values()
    );

  }


  // =========================================================
  // CHECK USER HAS PERMISSION
  // =========================================================

  userHasPermission(
    user: User,
    permissionCode: string
  ): boolean {

    return this.permissionService
      .userHasPermission(
        user,
        permissionCode
      );

  }


  // =========================================================
  // TOGGLE USER STATUS
  // =========================================================

  toggleUserStatus(
    user: User
  ): void {

    if (!this.canChangeUserStatus()) {

      alert(
        'You do not have permission to change user status.'
      );

      return;

    }


    if (user.id === 1) {

      alert(
        'The main system administrator cannot be deactivated.'
      );

      return;

    }


    const action =
      user.isActive
        ? 'deactivate'
        : 'activate';


    const confirmed =
      confirm(
        `Are you sure you want to ${action} ${user.firstName} ${user.lastName}?`
      );


    if (!confirmed) {

      return;

    }


    this.users.update(
      users =>

        users.map(item => {

          if (
            item.id !== user.id
          ) {

            return item;

          }


          return {

            ...item,

            isActive:
              !item.isActive

          };

        })

    );

  }


  // =========================================================
  // DELETE USER
  // =========================================================

  deleteUser(
    user: User
  ): void {

    if (!this.canDeleteUsers()) {

      alert(
        'You do not have permission to delete users.'
      );

      return;

    }


    if (user.id === 1) {

      alert(
        'The main system administrator cannot be deleted.'
      );

      return;

    }


    const confirmed =
      confirm(
        `Are you sure you want to delete ${user.firstName} ${user.lastName}?`
      );


    if (!confirmed) {

      return;

    }


    this.users.update(
      users =>

        users.filter(
          item =>
            item.id !== user.id
        )

    );

  }


  // =========================================================
  // INITIALS
  // =========================================================

  getInitials(
    user: User
  ): string {

    const first =
      user.firstName
        ?.charAt(0)
        .toUpperCase() ?? '';


    const last =
      user.lastName
        ?.charAt(0)
        .toUpperCase() ?? '';


    return `${first}${last}`;

  }

}