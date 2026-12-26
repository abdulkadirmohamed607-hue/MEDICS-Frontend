
import {
  Injectable,
  signal,
  computed,
  inject,
  PLATFORM_ID
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';

import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import { Observable, of } from 'rxjs';

import {
  catchError,
  finalize,
  map
} from 'rxjs/operators';

import { environment } from '../../../environments/environment';

import { User } from '../models/user';
import { Role } from '../models/role';
import { Permission } from '../models/permission';

import { ApiService } from './api.service';
import { RoleService } from './role.service';
import { PermissionService } from './permission.service';

// =========================================================
// BACKEND RESPONSE INTERFACES
// =========================================================

interface BackendUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  employee_number?: string;
  phone_number?: string;
  job_title?: string;
  pf_number?: string;
  sub_department?: string;
  branch?: string;
  role_id: number | null;
  role_name: string | null;
  permissions: string[];
  is_active: boolean;
}

interface LoginResponse {
  access: string;
  refresh: string;
  user: BackendUser;
}

interface SavedSession {
  username: string;
  roleId: number | null;
  role: string | null;
  access: string;
  refresh: string;
  user: User;
}

// =========================================================
// AUTH SERVICE
// =========================================================

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly platformId = inject(PLATFORM_ID);

  private readonly http = inject(HttpClient);

  private readonly apiService = inject(ApiService);

  private readonly roleService = inject(RoleService);

  private readonly permissionService = inject(PermissionService);

  private readonly storageKey = 'medics_user';

  private readonly accessTokenKey = 'medics_access';

  private readonly refreshTokenKey = 'medics_refresh';

  private readonly currentUser = signal<User | null>(null);

  readonly user = computed(() => this.currentUser());

  constructor() {
    this.restoreSession();
  }

  // =========================================================
  // LOGIN
  // =========================================================

  login(
    username: string,
    password: string
  ): Observable<boolean> {

    return this.apiService.post<LoginResponse>(
      'accounts/login/',
      {
        username: username.trim(),
        password
      }
    ).pipe(

      map(response => {

        if (
          !response?.access ||
          !response?.refresh ||
          !response?.user
        ) {
          return false;
        }

        const user = this.mapBackendUser(response.user);

        if (user.isActive === false || !user.role) {
          return false;
        }

        this.setUser(
          user,
          response.access,
          response.refresh
        );

        return this.isAuthenticated();
      }),

      catchError(error => {

        console.error(
          'MEDICS: Login failed:',
          error
        );

        return of(false);
      })
    );
  }

  // =========================================================
  // MAP BACKEND USER TO FRONTEND USER
  // =========================================================

  private mapBackendUser(data: BackendUser): User {

    const permissions = this.mapPermissions(
      data.permissions ?? []
    );

    const roleId = data.role_id ?? 0;

    const roleName = data.role_name ?? '';

    const existingRole = roleId
      ? this.roleService.getRoleById(roleId)
      : undefined;

    let role: Role | undefined;

    if (roleName) {

      role = {
        id: roleId,
        name: roleName,
        description: existingRole?.description ?? '',
        permissions
      };
    }

    return {
      id: data.id,
      username: data.username,
      email: data.email ?? '',
      firstName: data.first_name || data.username,
      lastName: data.last_name ?? '',
      employeeNumber: data.employee_number,
      phoneNumber: data.phone_number,
      jobTitle: data.job_title,
      pfNumber: data.pf_number,
      subDepartment: data.sub_department,
      branch: data.branch,
      role,
      permissions,
      isActive: data.is_active
    };
  }

  // =========================================================
  // MAP BACKEND PERMISSION CODES
  // =========================================================

  private mapPermissions(
    backendCodes: string[]
  ): Permission[] {

    const permissionMap: Record<string, string> = {

      dashboard_view: 'dashboard.view',

      users_view: 'users.view',
      users_add: 'users.create',
      users_change: 'users.edit',
      users_delete: 'users.delete',
      users_assign_role: 'users.assign-role',

      roles_view: 'roles.view',
      roles_add: 'roles.create',
      roles_change: 'roles.edit',
      roles_delete: 'roles.delete',
      roles_assign_permissions: 'roles.assign-permissions',

      administration_view: 'administration.view',

      settings_view: 'settings.view',
      settings_change: 'settings.edit',

      audit_logs_view: 'audit-logs.view',

      storage_view: 'storage.view',

      inventory_view: 'inventory.view',
      inventory_manage: 'inventory.manage',

      stock_levels_view: 'stock-levels.view',
      stock_taking_manage: 'stock-taking.manage',
      bin_card_view: 'bin-card.view',
      pricing_manage: 'pricing.manage',

      customers_view: 'customers.view',
      customers_add: 'customers.create',
      customers_change: 'customers.edit',

      billing_view: 'billing.view',
      billing_create: 'billing.create',
      billing_approve: 'billing.approve',
      billing_send_cashier: 'billing.send-cashier',
      billing_dispense: 'billing.dispense',

      sales_view: 'sales.view',
      sales_create: 'sales.create',
      sales_refund: 'sales.refund',

      reports_view: 'reports.view',
      reports_export: 'reports.export'
    };

    const availablePermissions =
      this.roleService.getAllPermissions();

    const result: Permission[] = [];

    backendCodes.forEach((backendCode, index) => {

      const codename =
        backendCode.split('.').pop() ?? backendCode;

      const frontendCode =
        permissionMap[codename] ??
        codename.replace(/_/g, '.');

      const existingPermission = availablePermissions.find(
        permission => permission.code === frontendCode
      );

      if (existingPermission) {

        result.push(existingPermission);

      } else {

        const name = frontendCode
          .split('.')
          .pop()!
          .split('-')
          .map(word =>
            word.charAt(0).toUpperCase() + word.slice(1)
          )
          .join(' ');

        result.push({
          id: 10000 + index,
          code: frontendCode,
          name,
          description: `Permission: ${frontendCode}`,
          module: frontendCode.split('.')[0]
        });
      }
    });

    return result;
  }

  // =========================================================
  // SET CURRENT USER AND SAVE SESSION
  // =========================================================

  setUser(
    user: User,
    accessToken?: string,
    refreshToken?: string
  ): void {

    this.currentUser.set(user);

    this.restorePermissions(user);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {

      const existingAccess = localStorage.getItem(
        this.accessTokenKey
      );

      const existingRefresh = localStorage.getItem(
        this.refreshTokenKey
      );

      const access = accessToken ?? existingAccess;

      const refresh = refreshToken ?? existingRefresh;

      if (access) {
        localStorage.setItem(this.accessTokenKey, access);
      }

      if (refresh) {
        localStorage.setItem(this.refreshTokenKey, refresh);
      }

      const session: SavedSession = {
        username: user.username ?? '',
        roleId: user.role?.id ?? null,
        role: user.role?.name ?? null,
        access: access ?? '',
        refresh: refresh ?? '',
        user
      };

      localStorage.setItem(
        this.storageKey,
        JSON.stringify(session)
      );

      console.log(
        'MEDICS: Session saved successfully.'
      );

    } catch (error) {

      console.error(
        'MEDICS: Unable to save session:',
        error
      );
    }
  }

  // =========================================================
  // RESTORE USER PERMISSIONS
  // =========================================================

  private restorePermissions(user: User): void {

    this.permissionService.clearCurrentUser();

    if (user.role?.name) {

      this.permissionService.setCurrentRole(
        user.role.name
      );
    }

    this.permissionService.setCurrentUserPermissions(
      Array.isArray(user.permissions)
        ? user.permissions
        : []
    );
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
  // GET ACCESS TOKEN
  // =========================================================

  getAccessToken(): string | null {

    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    return localStorage.getItem(this.accessTokenKey);
  }

  // =========================================================
  // GET REFRESH TOKEN
  // =========================================================

  getRefreshToken(): string | null {

    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    return localStorage.getItem(this.refreshTokenKey);
  }

  // =========================================================
  // LOGOUT
  // =========================================================

  logout(): Observable<void> {

    const refreshToken = this.getRefreshToken();

    const accessToken = this.getAccessToken();

    if (!refreshToken || !accessToken) {

      this.clearSession();

      return of(undefined);
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${accessToken}`
    });

    return this.http.post(
      `${environment.apiUrl}/accounts/logout/`,
      {
        refresh: refreshToken
      },
      {
        headers
      }
    ).pipe(

      map(() => undefined),

      catchError(error => {

        console.error(
          'MEDICS: Backend logout response:',
          error
        );

        return of(undefined);
      }),

      finalize(() => {
        this.clearSession();
      })
    );
  }

  // =========================================================
  // CLEAR SESSION
  // =========================================================

  private clearSession(): void {

    this.currentUser.set(null);

    this.permissionService.clearCurrentUser();

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    localStorage.removeItem(this.storageKey);

    localStorage.removeItem(this.accessTokenKey);

    localStorage.removeItem(this.refreshTokenKey);

    console.log('MEDICS: Session cleared.');
  }

  // =========================================================
  // RESTORE SESSION AFTER BROWSER REFRESH
  // =========================================================

  private restoreSession(): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    console.log(
      'MEDICS: Starting session restoration...'
    );

    try {

      const savedSession = localStorage.getItem(
        this.storageKey
      );

      const accessToken = localStorage.getItem(
        this.accessTokenKey
      );

      const refreshToken = localStorage.getItem(
        this.refreshTokenKey
      );

      console.log(
        'MEDICS: Saved session exists:',
        !!savedSession
      );

      console.log(
        'MEDICS: Access token exists:',
        !!accessToken
      );

      console.log(
        'MEDICS: Refresh token exists:',
        !!refreshToken
      );

      if (!savedSession) {
        console.warn('MEDICS: No saved session found.');
        return;
      }

      const session = JSON.parse(
        savedSession
      ) as SavedSession;

      const userData = session.user as (
        User & {
          role?: Role | string | null;
          isActive?: boolean;
        }
      );

      if (!userData || !userData.username) {

        console.error(
          'MEDICS: Saved user information is invalid.'
        );

        this.clearSession();

        return;
      }

      // Use role from saved user, or session as fallback.
      const savedRole = userData.role;

      const roleName =
        typeof savedRole === 'string'
          ? savedRole
          : savedRole?.name ?? session.role ?? '';

      const roleId =
        typeof savedRole === 'object' && savedRole !== null
          ? savedRole.id
          : session.roleId ?? 0;

      if (!roleName) {

        console.error(
          'MEDICS: User role is missing from saved session.'
        );

        this.clearSession();

        return;
      }

      // Rebuild role to ensure it has the correct structure.
      const role: Role = {
        id: roleId,
        name: roleName,
        description:
          typeof savedRole === 'object' && savedRole !== null
            ? savedRole.description ?? ''
            : '',
        permissions:
          typeof savedRole === 'object' && savedRole !== null
            ? savedRole.permissions ?? userData.permissions ?? []
            : userData.permissions ?? []
      };

      const user = {
        ...userData,
        role,
        permissions: Array.isArray(userData.permissions)
          ? userData.permissions
          : [],
        isActive: userData.isActive !== false
      } as User;

      // Only reject a user explicitly marked inactive.
      if (user.isActive === false) {

        console.error(
          'MEDICS: Saved account is inactive.'
        );

        this.clearSession();

        return;
      }

      // Restore the session in Angular memory.
      this.currentUser.set(user);

      // Restore role and permissions.
      this.restorePermissions(user);

      // Restore token values if one is missing from its own key.
      const finalAccess =
        accessToken || session.access;

      const finalRefresh =
        refreshToken || session.refresh;

      if (finalAccess && !accessToken) {
        localStorage.setItem(
          this.accessTokenKey,
          finalAccess
        );
      }

      if (finalRefresh && !refreshToken) {
        localStorage.setItem(
          this.refreshTokenKey,
          finalRefresh
        );
      }

      console.log(
        'MEDICS: Backend session restored successfully.',
        {
          username: user.username,
          role: user.role?.name,
          authenticated: this.isAuthenticated(),
          accessTokenExists: !!finalAccess,
          refreshTokenExists: !!finalRefresh
        }
      );

    } catch (error) {

      console.error(
        'MEDICS: Session restoration failed:',
        error
      );

      this.clearSession();
    }
  }
}
