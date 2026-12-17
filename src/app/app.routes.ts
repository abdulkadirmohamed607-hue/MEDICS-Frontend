
import { Routes } from '@angular/router';
import { permissionGuard } from './core/guards/permission.guard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [

  // ==========================================
  // LOGIN
  // ==========================================
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  // ==========================================
  // DEFAULT REDIRECT
  // ==========================================
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================
  {
    path: 'dashboard',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'dashboard.view' },
    loadComponent: () =>
      import('./features/dashboard/dashboard')
        .then(m => m.Dashboard)
  },

  // ==========================================
  // STORAGE
  // ==========================================
  {
    path: 'storage',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'storage.view' },
    loadComponent: () =>
      import('./features/storage/storage')
        .then(m => m.Storage)
  },

  // ==========================================
  // POS
  // ==========================================
  {
    path: 'pos',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'pos.view' },
    loadComponent: () =>
      import('./features/pos/pos')
        .then(m => m.Pos),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'customers'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/pos/dashboard/dashboard')
            .then(m => m.Dashboard)
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./features/pos/customers/customers')
            .then(m => m.Customers)
      }
    ]
  },

  // ==========================================
  // REPORTS
  // ==========================================
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reports/reports')
        .then(m => m.Reports)
  },

  // ==========================================
  // USER MANAGEMENT
  // ==========================================
  {
    path: 'user-management',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'users.view' },

    loadComponent: () =>
      import('./features/user-management/user-management')
        .then(m => m.UserManagement),

    children: [

      // Default page: Employee Manager
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'employee-manager'
      },

      // ==========================================
      // EMPLOYEE MANAGER
      // ==========================================
      {
        path: 'employee-manager',
        loadComponent: () =>
          import('./features/employee-manager/employee-manager')
            .then(m => m.EmployeeManager)
      },

      // ==========================================
      // OLD USERS URL - BACKWARD COMPATIBILITY
      // ==========================================
      {
        path: 'users',
        pathMatch: 'full',
        redirectTo: 'employee-manager'
      },

      // ==========================================
      // ROLES & PERMISSIONS
      // ==========================================
      {
        path: 'roles-permissions',
        loadComponent: () =>
          import('./features/roles-permissions/roles-permissions')
            .then(m => m.RolesPermissions)
      }
    ]
  },

  // ==========================================
  // ADMINISTRATION
  // ==========================================
  {
    path: 'administration',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'administration.view' },
    loadComponent: () =>
      import('./features/administration/administration')
        .then(m => m.Administration)
  },

  // ==========================================
  // SYSTEM SETTINGS
  // ==========================================
  {
    path: 'administration/system-settings',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'administration.view' },
    loadComponent: () =>
      import('./features/administration/system-settings/system-settings')
        .then(m => m.SystemSettings)
  },

  // ==========================================
  // PAGE NOT FOUND
  // ==========================================
  {
    path: '**',
    redirectTo: 'login'
  }

];
