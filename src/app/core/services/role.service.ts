import { Injectable, signal } from '@angular/core';

import { Permission } from '../models/permission';
import { Role } from '../models/role';

@Injectable({
  providedIn: 'root'
})
export class RoleService {

  // =========================================================
  // ALL SYSTEM PERMISSIONS
  // =========================================================

  private readonly allPermissions: Permission[] = [

    // =======================================================
    // DASHBOARD
    // =======================================================

    {
      id: 1,
      code: 'dashboard.view',
      name: 'View Dashboard',
      description: 'Allow user to access dashboard',
      module: 'Dashboard'
    },

    // =======================================================
    // USERS
    // =======================================================

    {
      id: 10,
      code: 'users.view',
      name: 'View Users',
      description: 'Allow user to view system users',
      module: 'Users'
    },

    {
      id: 11,
      code: 'users.create',
      name: 'Create Users',
      description: 'Allow user to create new users',
      module: 'Users'
    },

    {
      id: 12,
      code: 'users.edit',
      name: 'Edit Users',
      description: 'Allow user to edit users',
      module: 'Users'
    },

    {
      id: 13,
      code: 'users.delete',
      name: 'Delete Users',
      description: 'Allow user to delete users',
      module: 'Users'
    },

    {
      id: 14,
      code: 'users.assign-role',
      name: 'Assign Roles',
      description: 'Allow user to assign roles to users',
      module: 'Users'
    },

    {
      id: 15,
      code: 'users.change-status',
      name: 'Change User Status',
      description: 'Allow user to activate or deactivate users',
      module: 'Users'
    },

    // =======================================================
    // STORAGE
    // =======================================================

    {
      id: 20,
      code: 'storage.view',
      name: 'View Storage',
      description: 'Allow user to view medicines and stock',
      module: 'Storage'
    },

    {
      id: 21,
      code: 'storage.create',
      name: 'Add Medicine',
      description: 'Allow user to add medicines',
      module: 'Storage'
    },

    {
      id: 22,
      code: 'storage.edit',
      name: 'Edit Medicine',
      description: 'Allow user to edit medicines',
      module: 'Storage'
    },

    {
      id: 23,
      code: 'storage.delete',
      name: 'Delete Medicine',
      description: 'Allow user to delete medicines',
      module: 'Storage'
    },

    // =======================================================
    // RECEIVING
    // =======================================================

    {
      id: 30,
      code: 'receiving.view',
      name: 'View Receiving',
      description: 'Allow user to view receiving records',
      module: 'Receiving'
    },

    {
      id: 31,
      code: 'receiving.create',
      name: 'Create Receiving',
      description: 'Allow user to receive medicines',
      module: 'Receiving'
    },

    {
      id: 32,
      code: 'receiving.edit',
      name: 'Edit Receiving',
      description: 'Allow user to edit receiving records',
      module: 'Receiving'
    },

    // =======================================================
    // POS
    // =======================================================

    {
      id: 40,
      code: 'pos.view',
      name: 'View POS',
      description: 'Allow user to access point of sale',
      module: 'POS'
    },

    {
      id: 41,
      code: 'pos.create',
      name: 'Create Sale',
      description: 'Allow user to make sales',
      module: 'POS'
    },

    {
      id: 42,
      code: 'pos.cancel',
      name: 'Cancel Sale',
      description: 'Allow user to cancel sales',
      module: 'POS'
    },

    // =======================================================
    // STOCK TAKING
    // =======================================================

    {
      id: 50,
      code: 'stock-taking.view',
      name: 'View Stock Taking',
      description: 'Allow user to view stock taking',
      module: 'Stock Taking'
    },

    {
      id: 51,
      code: 'stock-taking.create',
      name: 'Create Stock Taking',
      description: 'Allow user to create stock taking',
      module: 'Stock Taking'
    },

    {
      id: 52,
      code: 'stock-taking.edit',
      name: 'Edit Stock Taking',
      description: 'Allow user to edit stock taking',
      module: 'Stock Taking'
    },

    // =======================================================
    // REVENUE
    // =======================================================

    {
      id: 60,
      code: 'revenue.view',
      name: 'View Revenue',
      description: 'Allow user to view revenue',
      module: 'Revenue'
    },

    // =======================================================
    // REPORTS
    // =======================================================

    {
      id: 70,
      code: 'reports.view',
      name: 'View Reports',
      description: 'Allow user to view reports',
      module: 'Reports'
    },

    {
      id: 71,
      code: 'reports.sales',
      name: 'Sales Reports',
      description: 'Allow user to view sales reports',
      module: 'Reports'
    },

    {
      id: 72,
      code: 'reports.stock',
      name: 'Stock Reports',
      description: 'Allow user to view stock reports',
      module: 'Reports'
    },

    {
      id: 73,
      code: 'reports.receiving',
      name: 'Receiving Reports',
      description: 'Allow user to view receiving reports',
      module: 'Reports'
    }

  ];


  // =========================================================
  // ROLES
  // =========================================================

  private readonly rolesSignal =
    signal<Role[]>([]);


  constructor() {

    this.initializeRoles();

  }


  // =========================================================
  // INITIALIZE ROLES
  // =========================================================

  private initializeRoles(): void {

    const roles: Role[] = [

      // =====================================================
      // ADMIN
      // =====================================================

      {
        id: 1,

        name: 'Admin',

        description:
          'Full system administrator with access to all modules and permissions.',

        permissions: [
          ...this.allPermissions
        ]

      },


      // =====================================================
      // MANAGER
      // =====================================================

      {
        id: 2,

        name: 'Manager',

        description:
          'Manage pharmacy operations without access to user administration.',

        permissions:
          this.getPermissions([

            'dashboard.view',

            'storage.view',
            'storage.create',
            'storage.edit',

            'receiving.view',
            'receiving.create',
            'receiving.edit',

            'pos.view',
            'pos.create',
            'pos.cancel',

            'stock-taking.view',
            'stock-taking.create',
            'stock-taking.edit',

            'revenue.view'

          ])

      },


      // =====================================================
      // DISPENSER
      // =====================================================

      {
        id: 3,

        name: 'Dispenser',

        description:
          'Handle medicine dispensing and sales operations.',

        permissions:
          this.getPermissions([

            'dashboard.view',

            'storage.view',

            'pos.view',
            'pos.create'

          ])

      }

    ];


    this.rolesSignal.set(roles);

  }


  // =========================================================
  // GET PERMISSIONS BY CODE
  // =========================================================

  private getPermissions(
    codes: string[]
  ): Permission[] {

    return this.allPermissions.filter(
      permission =>
        codes.includes(permission.code)
    );

  }


  // =========================================================
  // GET ALL ROLES
  // =========================================================

  getRoles(): Role[] {

    return this.rolesSignal();

  }


  // =========================================================
  // GET ROLE BY ID
  // =========================================================

  getRoleById(
    id: number
  ): Role | undefined {

    return this.rolesSignal().find(
      role =>
        role.id === id
    );

  }


  // =========================================================
  // GET ROLE BY NAME
  // =========================================================

  getRoleByName(
    name:
      'Admin'
      | 'Manager'
      | 'Dispenser'
  ): Role | undefined {

    return this.rolesSignal().find(
      role =>
        role.name === name
    );

  }


  // =========================================================
  // GET ALL PERMISSIONS
  // =========================================================

  getAllPermissions(): Permission[] {

    return [
      ...this.allPermissions
    ];

  }


  // =========================================================
  // CHECK ROLE PERMISSION
  // =========================================================

  roleHasPermission(
    roleName:
      'Admin'
      | 'Manager'
      | 'Dispenser',

    permissionCode: string

  ): boolean {

    const role =
      this.getRoleByName(roleName);


    if (!role) {

      return false;

    }


    return role.permissions.some(
      permission =>
        permission.code === permissionCode
    );

  }
    // =========================================================
  // UPDATE ROLE PERMISSIONS
  // =========================================================

  updateRolePermissions(
    roleId: number,
    permissionCodes: string[]
  ): boolean {

    // Admin must always retain all permissions.
    if (roleId === 1) {
      return false;
    }

    const roleExists = this.rolesSignal().some(
      role => role.id === roleId
    );

    if (!roleExists) {
      return false;
    }

    // Keep only valid permission codes.
    const validPermissions = this.allPermissions.filter(
      permission => permissionCodes.includes(permission.code)
    );

    this.rolesSignal.update(roles =>
      roles.map(role =>
        role.id === roleId
          ? {
              ...role,
              permissions: validPermissions
            }
          : role
      )
    );

    return true;
  }

}