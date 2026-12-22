import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';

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
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    this.loadUser();
  }

  /**
   * Load logged-in user
   */
  private loadUser(): void {
    /*
     * localStorage only exists in browser.
     * Prevent SSR from accessing it.
     */
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const storedUser = localStorage.getItem('medics_user');

    /*
     * No logged-in user
     */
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
   * Check whether current user can access a specific module.
   */
  canAccess(module: string): boolean {
    const currentRole = this.role.trim().toLowerCase();

    /*
     * ADMIN - full access
     */
    if (
      currentRole === 'admin' ||
      currentRole === 'administrator'
    ) {
      return true;
    }

    /*
     * MANAGER
     */
    if (currentRole === 'manager') {
      const managerModules = [
        'Storage',
        'POS',
        'Stock Taking',
        'Receiving',
        'Revenue',
        'Reports'
      ];

      return managerModules.includes(module);
    }

    /*
     * DISPENSER
     */
    if (currentRole === 'dispenser') {
      return module === 'POS';
    }

    // Unknown role: deny access by default.
    return false;
  }

  /**
   * Open selected module.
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
   * Logout current user.
   * Kept available for compatibility with existing dashboard logic.
   */
  logout(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    localStorage.removeItem('medics_user');
    this.router.navigate(['/login']);
  }
}
