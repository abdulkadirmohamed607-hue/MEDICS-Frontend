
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
  role: 'Admin' | 'Manager' | 'Dispenser';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly platformId = inject(PLATFORM_ID);
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);

  private readonly storageKey = 'medics_user';

  private readonly demoUsers: DemoAccount[] = [
    { username: 'admin', password: 'admin123', role: 'Admin' },
    { username: 'manager', password: 'manager123', role: 'Manager' },
    { username: 'dispenser', password: 'dispense123', role: 'Dispenser' }
  ];

  private readonly currentUser = signal<User | null>(null);

  readonly user = computed(() => this.currentUser());

  constructor() {
    this.restoreSession();
  }

  login(username: string, password: string): boolean {
    const account = this.demoUsers.find(
      item =>
        item.username === username.trim().toLowerCase() &&
        item.password === password
    );

    if (!account) {
      return false;
    }

    const role = this.roleService.getRoleByName(account.role);

    if (!role) {
      return false;
    }

    const user: User = {
      id: role.id,
      firstName: account.username.charAt(0).toUpperCase() + account.username.slice(1),
      lastName: 'User',
      email: `${account.username}@medics.com`,
      role,
      permissions: [],
      isActive: true
    };

    this.setUser(user);
    return true;
  }

  setUser(user: User): void {
    this.currentUser.set(user);

    this.permissionService.setCurrentRole(user.role.name);
    this.permissionService.setCurrentUserPermissions(
      user.permissions ?? []
    );

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify({
          username: user.firstName.toLowerCase(),
          role: user.role.name
        })
      );
    }
  }

  getCurrentUser(): User | null {
    return this.currentUser();
  }

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  logout(): void {
    this.currentUser.set(null);
    this.permissionService.clearCurrentUser();

    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.storageKey);
    }
  }

  private restoreSession(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const savedSession = localStorage.getItem(this.storageKey);

    if (!savedSession) {
      return;
    }

    try {
      const session = JSON.parse(savedSession) as {
        username: string;
        role: 'Admin' | 'Manager' | 'Dispenser';
      };

      const role = this.roleService.getRoleByName(session.role);

      if (!role || !session.username) {
        this.logout();
        return;
      }

      const user: User = {
        id: role.id,
        firstName: session.username.charAt(0).toUpperCase() + session.username.slice(1),
        lastName: 'User',
        email: `${session.username}@medics.com`,
        role,
        permissions: [],
        isActive: true
      };

      this.currentUser.set(user);
      this.permissionService.setCurrentRole(role.name);
      this.permissionService.setCurrentUserPermissions([]);
    } catch {
      this.logout();
    }
  }
}
