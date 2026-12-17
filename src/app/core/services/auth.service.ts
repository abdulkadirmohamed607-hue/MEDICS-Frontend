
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
  username?: string;
  roleId?: number;
  role?: string | null;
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

    return true;
  }

  // =========================================================
  // SET CURRENT USER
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

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify({
          username:
            user.username ??
            user.firstName.toLowerCase(),
          roleId: user.role?.id ?? null,
          role: user.role?.name ?? null
        })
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
    }
  }

  // =========================================================
  // RESTORE SESSION
  // =========================================================

  private restoreSession(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const savedSession = localStorage.getItem(this.storageKey);

    if (!savedSession) {
      return;
    }

    try {
      const session = JSON.parse(savedSession) as SavedSession;

      if (!session.username) {
        this.logout();
        return;
      }

      // Prefer role ID; fallback supports older saved sessions.
      const role = session.roleId !== undefined &&
        session.roleId !== null
        ? this.roleService.getRoleById(session.roleId)
        : session.role
          ? this.roleService.getRoleByName(session.role)
          : undefined;

      if (!role) {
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

      this.currentUser.set(user);

      this.permissionService.clearCurrentUser();

      this.permissionService.setCurrentRole(role.name);

      this.permissionService.setCurrentUserPermissions([]);
      
      // Rewrite old sessions using the current role ID.
      this.setUser(user);

    } catch (error) {
      console.error('Unable to restore login session:', error);
      this.logout();
    }
  }
}
