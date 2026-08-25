import { Routes } from '@angular/router';

import { permissionGuard } from './core/guards/permission.guard';

export const routes: Routes = [

  // =========================================================
  // DEFAULT ROUTE
  // =========================================================
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  // =========================================================
  // LOGIN
  // =========================================================
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  // =========================================================
  // DASHBOARD
  // =========================================================
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard')
        .then(m => m.Dashboard)
  },

  // =========================================================
  // STORAGE
  // Required permission: storage.view
  // =========================================================
  {
    path: 'storage',
    canActivate: [permissionGuard],
    data: {
      permission: 'storage.view'
    },
    loadComponent: () =>
      import('./features/storage/storage')
        .then(m => m.Storage)
  },

  // =========================================================
  // RECEIVING
  // Required permission: receiving.view
  // =========================================================
  {
  path: 'receiving',
  canActivate: [permissionGuard],
  data: {
    permission: 'receiving.view'
  },
  loadComponent: () =>
    import('./features/receiving/receiving')
      .then(m => m.Receiving)
},

  // =========================================================
  // POS
  // Required permission: pos.view
  // =========================================================
  {
    path: 'pos',
    canActivate: [permissionGuard],
    data: {
      permission: 'pos.view'
    },
    loadComponent: () =>
      import('./features/pos/pos')
        .then(m => m.PointOfSales)
  },

  // =========================================================
  // STOCK TAKING
  // Required permission: stock-taking.view
  // =========================================================
  {
  path: 'stock-taking',

  canActivate: [permissionGuard],

  data: {
    permission: 'stock-taking.view'
  },

  loadComponent: () =>
    import('./features/stock-taking/stock-taking')
      .then(m => m.StockTaking)
},

  // =========================================================
  // REVENUE
  // Required permission: revenue.view
  // =========================================================
  {
    path: 'revenue',
    canActivate: [permissionGuard],
    data: {
      permission: 'revenue.view'
    },
    loadComponent: () =>
      import('./features/revenue/revenue')
        .then(m => m.Revenue)
  },

  // =========================================================
  // REPORTS
  // Required permission: reports.view
  // =========================================================
  {
    path: 'reports',
    canActivate: [permissionGuard],
    data: {
      permission: 'reports.view'
    },
    loadComponent: () =>
      import('./features/reports/reports')
        .then(m => m.Reports)
  },

  // =========================================================
  // USERS
  // Required permission: users.view
  // =========================================================
  {
    path: 'users',
    canActivate: [permissionGuard],
    data: {
      permission: 'users.view'
    },
    loadComponent: () =>
      import('./features/users/users')
        .then(m => m.Users)
  },

  //==========================================================
  //Administration
  //==========================================================
  {
  path: 'administration',
  canActivate: [permissionGuard],
  data: {
    permission: 'administration.view'
  },
  loadComponent: () =>
    import('./features/administration/administration')
      .then(m => m.Administration)
},

  // =========================================================
  // UNKNOWN ROUTE
  // =========================================================
  {
    path: '**',
    redirectTo: 'login'
  }

];