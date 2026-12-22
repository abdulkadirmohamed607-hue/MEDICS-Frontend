
import {
  Injectable,
  signal,
  computed,
  inject,
  PLATFORM_ID
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';

import { User } from '../models/user';

import { RoleService } from './role.service';
import { PermissionService } from './permission.service';

interface DemoAccount {
  username: string;
  password: string;
  roleId: number;
}

interface SavedSession {
  username: string;
  roleId: number | null;
  role: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // =========================================================
  // DEPENDENCIES
  // =========================================================

  private readonly platformId = inject(PLATFORM_ID);

  private readonly roleService = inject(RoleService);

  private readonly permissionService = inject(PermissionService);

  private readonly storageKey = 'medics_user';

  // =========================================================
  // DEMO ACCOUNTS
  // =========================================================

  private readonly demoUsers: DemoAccount[] = [
    {
      username: 'admin',
      password: 'admin123',
      roleId: 1
    },
    {
      username: 'manager',
      password: 'manager123',
      roleId: 2
    },
    {
      username: 'dispenser',
      password: 'dispense123',
      roleId: 3
    }
  ];

  // =========================================================
  // CURRENT USER
  // =========================================================

  private readonly currentUser = signal<User | null>(null);

  readonly user = computed(() => this.currentUser());

  // =========================================================
  // CONSTRUCTOR
  // =========================================================

  constructor() {
    this.restoreSession();
  }

  // =========================================================
  // LOGIN
  // =========================================================

  login(username: string, password: string): boolean {

    const normalizedUsername = username.trim().toLowerCase();

    const account = this.demoUsers.find(
      item =>
        item.username === normalizedUsername &&
        item.password === password
    );

    if (!account) {
      return false;
    }

    const role = this.roleService.getRoleById(account.roleId);

    if (!role) {
      console.error('MEDICS: User role not found.');
      return false;
    }

    const user: User = {
      id: role.id,
      username: account.username,
      firstName:
        account.username.charAt(0).toUpperCase() +
        account.username.slice(1),
      lastName: 'User',
      email: `${account.username}@medics.com`,
      role,
      permissions: [],
      isActive: true
    };

    this.setUser(user);

    return this.isAuthenticated();
  }

  // =========================================================
  // SET CURRENT USER AND SAVE SESSION
  // =========================================================

  setUser(user: User): void {

    this.currentUser.set(user);

    this.permissionService.clearCurrentUser();

    if (user.role) {
      this.permissionService.setCurrentRole(user.role.name);
    }

    this.permissionService.setCurrentUserPermissions(
      user.permissions ?? []
    );

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {

      const session: SavedSession = {
        username:
          user.username ??
          user.firstName.toLowerCase(),

        roleId: user.role?.id ?? null,

        role: user.role?.name ?? null
      };

      localStorage.setItem(
        this.storageKey,
        JSON.stringify(session)
      );

      console.log(
        'MEDICS SESSION SAVED:',
        localStorage.getItem(this.storageKey)
      );

    } catch (error) {

      console.error(
        'MEDICS: Unable to save login session:',
        error
      );

    }
  }

  // =========================================================
  // GET CURRENT USER
  // =========================================================

  getCurrentUser(): User | null {
    return this.currentUser();
  }

  // =========================================================
  // AUTHENTICATION STATUS
  // =========================================================

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  // =========================================================
  // LOGOUT
  // =========================================================

  logout(): void {

    this.currentUser.set(null);

    this.permissionService.clearCurrentUser();

    if (isPlatformBrowser(this.platformId)) {

      localStorage.removeItem(this.storageKey);

      console.log('MEDICS: User logged out.');
    }
  }

  // =========================================================
  // RESTORE SESSION AFTER REFRESH
  // =========================================================

  private restoreSession(): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {

      const savedSession = localStorage.getItem(this.storageKey);

      if (!savedSession) {
        console.log('MEDICS: No saved login session found.');
        return;
      }

      const session = JSON.parse(savedSession) as SavedSession;

      if (!session.username) {
        console.warn('MEDICS: Invalid saved session.');
        this.logout();
        return;
      }

      // Restore role using role ID first.
      const role =
        session.roleId !== null &&
        session.roleId !== undefined
          ? this.roleService.getRoleById(session.roleId)
          : session.role
            ? this.roleService.getRoleByName(session.role)
            : undefined;

      if (!role) {
        console.error('MEDICS: Saved user role could not be restored.');
        this.logout();
        return;
      }

      const user: User = {
        id: role.id,
        username: session.username,
        firstName:
          session.username.charAt(0).toUpperCase() +
          session.username.slice(1),
        lastName: 'User',
        email: `${session.username}@medics.com`,
        role,
        permissions: [],
        isActive: true
      };

      // Restore authenticated user.
      this.currentUser.set(user);

      // Restore role permissions.
      this.permissionService.clearCurrentUser();

      this.permissionService.setCurrentRole(role.name);

      this.permissionService.setCurrentUserPermissions(
        user.permissions ?? []
      );

      console.log(
        'MEDICS: Login session restored successfully.',
        session.username
      );

    } catch (error) {

      console.error(
        'MEDICS: Unable to restore login session:',
        error
      );

      this.logout();
    }
  }
}
