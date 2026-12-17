
import {
  Injectable,
  signal,
  PLATFORM_ID,
  inject
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';

import { Permission } from '../models/permission';
import { Role } from '../models/role';

@Injectable({
  providedIn: 'root'
})
export class RoleService {

  private readonly platformId = inject(PLATFORM_ID);

  private readonly storageKey = 'medics_roles';

  // =========================================================
  // ALL SYSTEM PERMISSIONS
  // =========================================================

  private readonly allPermissions: Permission[] = [

    {
      id: 1,
      code: 'dashboard.view',
      name: 'View Dashboard',
      description: 'Allow user to access dashboard',
      module: 'Dashboard'
    },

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

    {
      id: 60,
      code: 'revenue.view',
      name: 'View Revenue',
      description: 'Allow user to view revenue',
      module: 'Revenue'
    },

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
  // DEFAULT ROLES
  // =========================================================

  private readonly defaultRoles: Role[] = [

    {
      id: 1,
      name: 'Admin',
      description:
        'Full system administrator with access to all modules and permissions.',
      permissions: [...this.allPermissions]
    },

    {
      id: 2,
      name: 'Manager',
      description:
        'Manage pharmacy operations without access to user administration.',
      permissions: this.getPermissions([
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

    {
      id: 3,
      name: 'Dispenser',
      description:
        'Handle medicine dispensing and sales operations.',
      permissions: this.getPermissions([
        'dashboard.view',
        'storage.view',
        'pos.view',
        'pos.create'
      ])
    }
  ];

  // =========================================================
  // ROLES SIGNAL
  // =========================================================

  private readonly rolesSignal = signal<Role[]>([]);

  constructor() {
    this.initializeRoles();
  }

  // =========================================================
  // INITIALIZE AND RESTORE ROLES
  // =========================================================

  private initializeRoles(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.rolesSignal.set(this.cloneDefaultRoles());
      return;
    }

    try {
      const savedData = localStorage.getItem(this.storageKey);

      if (!savedData) {
        this.rolesSignal.set(this.cloneDefaultRoles());
        this.persistRoles();
        return;
      }

      const parsed: unknown = JSON.parse(savedData);

      if (!Array.isArray(parsed)) {
        throw new Error('Invalid saved roles data.');
      }

      const restoredRoles: Role[] = parsed
        .filter((item: any) =>
          item &&
          typeof item.id === 'number' &&
          typeof item.name === 'string' &&
          typeof item.description === 'string' &&
          Array.isArray(item.permissionCodes)
        )
        .map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          permissions: this.getPermissions(item.permissionCodes)
        }));

      // Always restore the protected default Admin.
      const admin = this.cloneDefaultRoles()
        .find(role => role.id === 1)!;

      const otherRoles = restoredRoles.filter(
        role => role.id !== 1 &&
          role.name.trim().toLowerCase() !== 'admin'
      );

      this.rolesSignal.set([
        admin,
        ...otherRoles
      ]);

      this.persistRoles();

    } catch (error) {
      console.error('Unable to restore roles:', error);

      this.rolesSignal.set(this.cloneDefaultRoles());
      this.persistRoles();
    }
  }

  private cloneDefaultRoles(): Role[] {
    return this.defaultRoles.map(role => ({
      ...role,
      permissions: [...role.permissions]
    }));
  }

  // =========================================================
  // SAVE ROLES TO LOCAL STORAGE
  // =========================================================

  private persistRoles(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      const data = this.rolesSignal().map(role => ({
        id: role.id,
        name: role.name,
        description: role.description,
        permissionCodes: role.permissions.map(
          permission => permission.code
        )
      }));

      localStorage.setItem(
        this.storageKey,
        JSON.stringify(data)
      );

    } catch (error) {
      console.error('Unable to save roles:', error);
    }
  }

  // =========================================================
  // GET PERMISSIONS BY CODE
  // =========================================================

  private getPermissions(codes: string[]): Permission[] {
    return this.allPermissions.filter(
      permission => codes.includes(permission.code)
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

  getRoleById(id: number): Role | undefined {
    return this.rolesSignal().find(
      role => role.id === id
    );
  }

  // =========================================================
  // GET ROLE BY NAME
  // =========================================================

  getRoleByName(name: string): Role | undefined {
    return this.rolesSignal().find(
      role => role.name.toLowerCase() === name.toLowerCase()
    );
  }

  // =========================================================
  // GET ALL PERMISSIONS
  // =========================================================

  getAllPermissions(): Permission[] {
    return [...this.allPermissions];
  }

  // =========================================================
  // CHECK ROLE PERMISSION
  // =========================================================

  roleHasPermission(
    roleName: string,
    permissionCode: string
  ): boolean {
    const role = this.getRoleByName(roleName);

    if (!role) {
      return false;
    }

    if (role.id === 1) {
      return true;
    }

    return role.permissions.some(
      permission => permission.code === permissionCode
    );
  }

  // =========================================================
  // ADD NEW ROLE
  // =========================================================

  addRole(name: string, description: string): boolean {
    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName || !cleanDescription) {
      return false;
    }

    if (cleanName.toLowerCase() === 'admin') {
      return false;
    }

    const duplicate = this.rolesSignal().some(
      role => role.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return false;
    }

    const nextId = Math.max(
      0,
      ...this.rolesSignal().map(role => role.id)
    ) + 1;

    const newRole: Role = {
      id: nextId,
      name: cleanName,
      description: cleanDescription,
      permissions: []
    };

    this.rolesSignal.update(roles => [
      ...roles,
      newRole
    ]);

    this.persistRoles();

    return true;
  }

  // =========================================================
  // UPDATE ROLE DETAILS
  // =========================================================

  updateRoleDetails(
    roleId: number,
    name: string,
    description: string
  ): boolean {
    if (roleId === 1) {
      return false;
    }

    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName || !cleanDescription) {
      return false;
    }

    if (cleanName.toLowerCase() === 'admin') {
      return false;
    }

    const duplicate = this.rolesSignal().some(
      role =>
        role.id !== roleId &&
        role.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return false;
    }

    const exists = this.getRoleById(roleId);

    if (!exists) {
      return false;
    }

    this.rolesSignal.update(roles =>
      roles.map(role =>
        role.id === roleId
          ? {
              ...role,
              name: cleanName,
              description: cleanDescription
            }
          : role
      )
    );

    this.persistRoles();

    return true;
  }

  // =========================================================
  // DELETE ROLE
  // =========================================================

  deleteRole(
    roleId: number,
    assignedUserCount = 0
  ): boolean {
    if (roleId === 1 || assignedUserCount > 0) {
      return false;
    }

    if (!this.getRoleById(roleId)) {
      return false;
    }

    this.rolesSignal.update(roles =>
      roles.filter(role => role.id !== roleId)
    );

    this.persistRoles();

    return true;
  }

  // =========================================================
  // UPDATE ROLE PERMISSIONS
  // =========================================================

  updateRolePermissions(
    roleId: number,
    permissionCodes: string[]
  ): boolean {
    if (roleId === 1) {
      return false;
    }

    if (!this.getRoleById(roleId)) {
      return false;
    }

    const validPermissions = this.getPermissions(
      permissionCodes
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

    this.persistRoles();

    return true;
  }
}
