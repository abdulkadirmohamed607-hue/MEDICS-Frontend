
import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { PermissionService } from '../../core/services/permission.service';

interface LoggedInUser {
  username: string;
  role: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [TopbarComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {

  username = 'System User';
  role = 'Administrator';

  constructor(
    private router: Router,
    private permissionService: PermissionService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    this.loadUser();
  }

  /**
   * Load logged-in user.
   */
  private loadUser(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const storedUser = localStorage.getItem('medics_user');

    if (!storedUser) {
      this.router.navigate(['/login']);
      return;
    }

    try {
      const user: LoggedInUser = JSON.parse(storedUser);

      this.username = user.username || 'System User';
      this.role = user.role || 'Administrator';

    } catch (error) {
      console.error('Invalid user session:', error);
      localStorage.removeItem('medics_user');
      this.router.navigate(['/login']);
    }
  }

  /**
   * Check module access using assigned role permissions.
   */
  canAccess(module: string): boolean {

    // Admin always has full access.
    const currentRole = this.role.trim().toLowerCase();

    if (
      currentRole === 'admin' ||
      currentRole === 'administrator'
    ) {
      return true;
    }

    switch (module) {

      case 'Storage':
        return this.permissionService.hasPermission(
          'accounts.storage_view'
        );

      case 'POS':
        return this.permissionService.hasAnyPermission([
          'accounts.customers_view',
          'accounts.billing_view',
          'accounts.sales_view'
        ]);

      case 'Reports':
        return this.permissionService.hasPermission(
          'accounts.reports_view'
        );

      case 'Users':
        return this.permissionService.hasPermission(
          'accounts.users_view'
        );

      case 'Administration':
        return this.permissionService.hasPermission(
          'accounts.administration_view'
        );

      case 'Stock Taking':
        return this.permissionService.hasPermission(
          'accounts.stock_taking_manage'
        );

      case 'Receiving':
        return this.permissionService.hasPermission(
          'accounts.inventory_manage'
        );

      case 'Revenue':
        return this.permissionService.hasPermission(
          'accounts.sales_view'
        );

      default:
        return false;
    }
  }

  /**
   * Open selected module only when permission is granted.
   */
  openModule(module: string, route: string): void {

    if (!this.canAccess(module)) {
      console.warn(
        `${this.role} does not have access to ${module}`
      );
      return;
    }

    this.router.navigate([route]);
  }

  /**
   * Logout.
   */
  logout(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    localStorage.removeItem('medics_user');
    this.router.navigate(['/login']);
  }
}
