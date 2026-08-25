
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface AdminModule {
  title: string;
  description: string;
  icon: string;
  color: string;
  route: string;
  count?: number;
}

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './administration.html',
  styleUrl: './administration.css'
})
export class Administration {

  /* =====================================================
     ADMINISTRATION MODULES
     ===================================================== */

  adminModules: AdminModule[] = [
    {
      title: 'User Management',
      description: 'Create, update and manage system users.',
      icon: 'bi-people',
      color: 'blue',
      route: '/users',
      count: 8
    },
    {
      title: 'Roles & Permissions',
      description: 'Manage roles and access permissions.',
      icon: 'bi-shield-lock',
      color: 'purple',
      route: '/administration/roles',
      count: 4
    },
    {
      title: 'Pharmacy Settings',
      description: 'Configure pharmacy information and preferences.',
      icon: 'bi-hospital',
      color: 'green',
      route: '/administration/pharmacy-settings'
    },
    {
      title: 'System Settings',
      description: 'Manage general system configuration.',
      icon: 'bi-gear',
      color: 'orange',
      route: '/administration/system-settings'
    },
    {
      title: 'Audit Logs',
      description: 'Monitor important activities performed in the system.',
      icon: 'bi-clock-history',
      color: 'red',
      route: '/administration/audit-logs'
    },
    {
      title: 'Backup & Restore',
      description: 'Manage system data backup and restoration.',
      icon: 'bi-database-check',
      color: 'cyan',
      route: '/administration/backup'
    }
  ];


  /* =====================================================
     SUMMARY
     ===================================================== */

  get totalModules(): number {
    return this.adminModules.length;
  }

  get userCount(): number {
    return 8;
  }

  get roleCount(): number {
    return 4;
  }

  get pendingTasks(): number {
    return 2;
  }


  /* =====================================================
     QUICK ACTIONS
     ===================================================== */

  quickAction(action: string): void {

    switch (action) {

      case 'user':
        window.location.href = '/users';
        break;

      case 'roles':
        window.location.href = '/administration/roles';
        break;

      case 'settings':
        window.location.href = '/administration/system-settings';
        break;

      default:
        break;
    }
  }
}