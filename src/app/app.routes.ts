import { Routes } from '@angular/router';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },

  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard')
        .then(m => m.Dashboard)
  },

  {
    path: 'storage',
    loadComponent: () =>
      import('./features/storage/storage')
        .then(m => m.Storage)
  },

  {
    path: 'receiving',
    loadComponent: () =>
      import('./features/receiving/receiving')
        .then(m => m.Receiving)
  },

  {
    path: 'pos',
    loadComponent: () =>
      import('./features/pos/pos')
        .then(m => m.Pos)
  },

  {
    path: 'stock-taking',
    loadComponent: () =>
      import('./features/stock-taking/stock-taking')
        .then(m => m.StockTaking)
  },

  {
    path: 'revenue',
    loadComponent: () =>
      import('./features/revenue/revenue')
        .then(m => m.Revenue)
  },

  {
    path: 'reports',
    loadComponent: () =>
      import('./features/reports/reports')
        .then(m => m.Reports)
  },

  {
    path: 'users',
    loadComponent: () =>
      import('./features/users/users')
        .then(m => m.Users)
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];