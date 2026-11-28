import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login').then(m => m.LoginPage) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then(m => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then(m => m.DashboardPage) },
      { path: 'units', loadComponent: () => import('./pages/units').then(m => m.UnitsPage) },
      { path: 'leases', loadComponent: () => import('./pages/leases').then(m => m.LeasesPage) },
      { path: 'invoices', loadComponent: () => import('./pages/invoices').then(m => m.InvoicesPage) },
      { path: 'maintenance', loadComponent: () => import('./pages/maintenance').then(m => m.MaintenancePage) },
      { path: 'owners', loadComponent: () => import('./pages/owners').then(m => m.OwnersPage) }
    ]
  },
  { path: '**', redirectTo: '' }
];
