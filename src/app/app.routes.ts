
import { Routes } from '@angular/router';
import { permissionGuard } from './core/guards/permission.guard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },

  {
    path: 'dashboard',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.dashboard_view' },
    loadComponent: () =>
      import('./features/dashboard/dashboard')
        .then(m => m.Dashboard)
  },

  {
    path: 'storage',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.storage_view' },
    loadComponent: () =>
      import('./features/storage/storage')
        .then(m => m.Storage)
  },

  {
    path: 'pos',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.billing_view' },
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

  {
    path: 'reports',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.reports_view' },
    loadComponent: () =>
      import('./features/reports/reports')
        .then(m => m.Reports)
  },

  {
    path: 'user-management',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.users_view' },
    loadComponent: () =>
      import('./features/user-management/user-management')
        .then(m => m.UserManagement),

    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'employee-manager'
      },
      {
        path: 'employee-manager',
        loadComponent: () =>
          import('./features/employee-manager/employee-manager')
            .then(m => m.EmployeeManager)
      },
      {
        path: 'users',
        pathMatch: 'full',
        redirectTo: 'employee-manager'
      },
      {
        path: 'roles-permissions',
        canActivate: [authGuard, permissionGuard],
        data: { permission: 'accounts.roles_view' },
        loadComponent: () =>
          import('./features/roles-permissions/roles-permissions')
            .then(m => m.RolesPermissions)
      }
    ]
  },

  {
    path: 'administration',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.administration_view' },
    loadComponent: () =>
      import('./features/administration/administration')
        .then(m => m.Administration)
  },

  {
    path: 'administration/system-settings',
    canActivate: [authGuard, permissionGuard],
    data: { permission: 'accounts.settings_view' },
    loadComponent: () =>
      import('./features/administration/system-settings/system-settings')
        .then(m => m.SystemSettings)
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
