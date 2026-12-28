
import {
  Injectable,
  inject,
  signal,
  computed,
  PLATFORM_ID
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import {
  Observable,
  throwError,
  of
} from 'rxjs';

import {
  catchError,
  finalize,
  map,
  tap,
  switchMap
} from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { RoleService } from './role.service';
import { PermissionService } from './permission.service';

// =====================================================
// INTERFACES
// =====================================================

export interface BackendUser {
  id: number;
  username: string;

  first_name?: string;
  middle_name?: string;
  last_name?: string;

  email?: string;
  phone_number?: string;

  role?: {
    id: number;
    name: string;
  } | string | null;

  role_id?: number | null;
  role_name?: string | null;

  permissions?: string[];
  is_active?: boolean;

  [key: string]: unknown;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: BackendUser;
}

export interface RefreshTokenResponse {
  access: string;
  refresh?: string;
}

export interface User {
  id: number;
  username: string;

  firstName: string;
  middleName?: string;
  lastName: string;

  email: string;

  role: any;
  permissions: string[];
  isActive: boolean;

  [key: string]: unknown;
}

interface SavedSession {
  user: User;
  username: string;
  roleId: number | null;
  role: string | null;
}

// =====================================================
// AUTH SERVICE
// =====================================================

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly roleService = inject(RoleService);
  private readonly permissionService = inject(PermissionService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly baseUrl = environment.apiUrl;

  private readonly USER_KEY = 'medics_user';
  private readonly ACCESS_KEY = 'medics_access';
  private readonly REFRESH_KEY = 'medics_refresh';

  private readonly browser = isPlatformBrowser(this.platformId);

  private readonly currentUser = signal<User | null>(null);

  readonly user = computed(() => this.currentUser());
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  constructor() {
    this.restoreSession();
  }

  // =====================================================
  // LOGIN
  // =====================================================

  login(username: string, password: string): Observable<User> {

    return this.http.post<LoginResponse>(
      `${this.baseUrl}/accounts/login/`,
      {
        username,
        password
      }
    ).pipe(

      switchMap(response => {

        if (
          !response.access ||
          !response.refresh ||
          !response.user
        ) {
          return throwError(
            () => new Error('Login response haijakamilika.')
          );
        }

        const user = this.mapBackendUser(response.user);

        this.setUser(
          user,
          response.access,
          response.refresh
        );

        return of(user);
      }),

      catchError(error => {

        this.clearSession();

        return throwError(() => error);
      })
    );
  }

  // =====================================================
  // MAP BACKEND USER
  // =====================================================

  private mapBackendUser(backendUser: BackendUser): User {

    const roleName =
      backendUser.role_name ??
      (
        typeof backendUser.role === 'string'
          ? backendUser.role
          : backendUser.role?.name
      ) ??
      'Dispenser';

    const roleId =
      backendUser.role_id ??
      (
        typeof backendUser.role === 'object' &&
        backendUser.role !== null
          ? backendUser.role.id
          : null
      );

    const role =
      this.roleService.getRoleByName(roleName) ??
      (
        roleId !== null
          ? this.roleService.getRoleById(roleId)
          : null
      ) ??
      roleName;

    const permissions: string[] =
      Array.isArray(backendUser.permissions)
        ? backendUser.permissions
        : [];

    return {
      id: backendUser.id,
      username: backendUser.username,

      firstName: backendUser.first_name ?? '',
      middleName: backendUser.middle_name ?? '',
      lastName: backendUser.last_name ?? '',

      email: backendUser.email ?? '',

      role,
      permissions,

      isActive: backendUser.is_active !== false
    };
  }

  // =====================================================
  // SET USER AND SAVE SESSION
  // =====================================================

  setUser(
    user: User,
    accessToken?: string,
    refreshToken?: string
  ): void {

    this.currentUser.set(user);

    if (this.browser) {

      if (accessToken) {
        localStorage.setItem(this.ACCESS_KEY, accessToken);
      }

      if (refreshToken) {
        localStorage.setItem(this.REFRESH_KEY, refreshToken);
      }

      const role = user.role;

      const savedSession: SavedSession = {
        user,
        username: user.username,

        roleId:
          typeof role === 'object' && role !== null
            ? role.id ?? null
            : null,

        role:
          typeof role === 'string'
            ? role
            : role?.name ?? null
      };

      localStorage.setItem(
        this.USER_KEY,
        JSON.stringify(savedSession)
      );
    }

    this.restorePermissions(user);
  }

  // =====================================================
  // RESTORE PERMISSIONS
  // =====================================================

  private restorePermissions(user: User): void {

    this.permissionService.clearCurrentUser();

    const roleName =
      typeof user.role === 'string'
        ? user.role
        : user.role?.name;

    if (roleName) {
      this.permissionService.setCurrentRole(roleName);
    }

    this.permissionService.setCurrentUserPermissions(
      user.permissions ?? []
    );
  }

  // =====================================================
  // REFRESH ACCESS TOKEN
  // =====================================================

  refreshAccessToken(): Observable<string> {

    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {

      this.clearSession();

      return throwError(
        () => new Error(
          'Refresh token haipo. Tafadhali login tena.'
        )
      );
    }

    return this.http.post<RefreshTokenResponse>(
      `${this.baseUrl}/accounts/token/refresh/`,
      {
        refresh: refreshToken
      }
    ).pipe(

      tap(response => {

        if (!response.access) {
          throw new Error(
            'Server haikurudisha access token.'
          );
        }

        if (this.browser) {

          localStorage.setItem(
            this.ACCESS_KEY,
            response.access
          );

          if (response.refresh) {
            localStorage.setItem(
              this.REFRESH_KEY,
              response.refresh
            );
          }
        }
      }),

      map(response => response.access),

      catchError(error => {

        if (
          error instanceof HttpErrorResponse &&
          (
            error.status === 401 ||
            error.status === 403
          )
        ) {
          this.clearSession();
        }

        return throwError(() => error);
      })
    );
  }

  // =====================================================
  // GET CURRENT USER
  // =====================================================

  getCurrentUser(): User | null {
    return this.currentUser();
  }

  // =====================================================
  // CHECK AUTHENTICATION
  // =====================================================

  isAuthenticated(): boolean {

    if (!this.browser) {
      return false;
    }

    return !!this.getAccessToken() && !!this.currentUser();
  }

  // =====================================================
  // GET ACCESS TOKEN
  // =====================================================

  getAccessToken(): string | null {

    if (!this.browser) {
      return null;
    }

    return localStorage.getItem(this.ACCESS_KEY);
  }

  // =====================================================
  // GET REFRESH TOKEN
  // =====================================================

  getRefreshToken(): string | null {

    if (!this.browser) {
      return null;
    }

    return localStorage.getItem(this.REFRESH_KEY);
  }

  // =====================================================
  // LOGOUT
  // =====================================================

  logout(): Observable<unknown> {

    const refreshToken = this.getRefreshToken();
    const accessToken = this.getAccessToken();

    if (!refreshToken || !accessToken) {
      this.clearSession();
      return of(null);
    }

    return this.http.post(
      `${this.baseUrl}/accounts/logout/`,
      {
        refresh: refreshToken
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    ).pipe(

      catchError(error => throwError(() => error)),

      finalize(() => {
        this.clearSession();
      })
    );
  }

  // =====================================================
  // CLEAR SESSION
  // =====================================================

  clearSession(): void {

    this.currentUser.set(null);
    this.permissionService.clearCurrentUser();

    if (this.browser) {
      localStorage.removeItem(this.USER_KEY);
      localStorage.removeItem(this.ACCESS_KEY);
      localStorage.removeItem(this.REFRESH_KEY);
    }
  }

  // =====================================================
  // RESTORE SESSION
  // =====================================================

  restoreSession(): void {

    if (!this.browser) {
      return;
    }

    const savedData = localStorage.getItem(this.USER_KEY);

    if (!savedData) {
      return;
    }

    try {

      const savedSession = JSON.parse(
        savedData
      ) as SavedSession;

      if (!savedSession.user) {
        this.clearSession();
        return;
      }

      const savedUser = savedSession.user;

      const role =
        (
          savedSession.role
            ? this.roleService.getRoleByName(savedSession.role)
            : null
        ) ??
        (
          savedSession.roleId !== null
            ? this.roleService.getRoleById(savedSession.roleId)
            : null
        );

      const restoredUser: User = {
        ...savedUser,

        role: role ?? savedSession.role ?? savedUser.role,

        permissions: savedUser.permissions ?? [],

        isActive: savedUser.isActive !== false
      };

      this.currentUser.set(restoredUser);

      this.restorePermissions(restoredUser);

    } catch (error) {

      console.error(
        'Failed to restore MEDICS session:',
        error
      );

      this.clearSession();
    }
  }
}
