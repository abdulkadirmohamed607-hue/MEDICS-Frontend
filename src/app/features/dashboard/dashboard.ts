import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';

interface LoggedInUser {
  username: string;
  role: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [],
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


    const storedUser =
      localStorage.getItem('medics_user');


    /*
     * No logged-in user
     */
    if (!storedUser) {

      this.router.navigate(['/login']);

      return;
    }


    try {

      const user: LoggedInUser =
        JSON.parse(storedUser);


      this.username =
        user.username || 'System User';


      this.role =
        user.role || 'Administrator';


    } catch (error) {

      console.error(
        'Invalid user session:',
        error
      );


      localStorage.removeItem(
        'medics_user'
      );


      this.router.navigate([
        '/login'
      ]);

    }

  }



  /**
   * Check whether current user
   * can access a specific module.
   */
  canAccess(module: string): boolean {

    const currentRole =
      this.role.trim().toLowerCase();


    /*
     * =========================================
     * ADMIN
     * =========================================
     *
     * Admin has FULL ACCESS to everything.
     */
    if (
      currentRole === 'admin' ||
      currentRole === 'administrator'
    ) {

      return true;

    }



    /*
     * =========================================
     * MANAGER
     * =========================================
     *
     * Manager:
     *
     * Storage       ACTIVE
     * POS           ACTIVE
     * Stock Taking  ACTIVE
     * Receiving     ACTIVE
     * Revenue       ACTIVE
     * Reports       ACTIVE
     * Users         LOCKED
     * Administration LOCKED
     */
    if (
      currentRole === 'manager'
    ) {

      const managerModules = [
        'Storage',
        'POS',
        'Stock Taking',
        'Receiving',
        'Revenue',
        'Reports'
      ];


      return managerModules.includes(
        module
      );

    }



    /*
     * =========================================
     * DISPENSER
     * =========================================
     *
     * Dispenser:
     *
     * Storage       LOCKED
     * POS           ACTIVE
     * Stock Taking  LOCKED
     * Receiving     LOCKED
     * Revenue       LOCKED
     * Reports       LOCKED
     * Users         LOCKED
     * Administration LOCKED
     */
    if (
      currentRole === 'dispenser'
    ) {

      return module === 'POS';

    }



    /*
     * Unknown role
     *
     * By default deny access.
     */
    return false;

  }



  /**
   * Open selected module.
   *
   * If user has permission,
   * navigate to the module.
   *
   * If locked, stay on dashboard.
   */
  openModule(
    module: string,
    route: string
  ): void {

    /*
     * Check permission first.
     */
    if (!this.canAccess(module)) {

      console.warn(
        `${this.role} does not have access to ${module}`
      );

      return;

    }


    /*
     * Navigate to module.
     */
    this.router.navigate([
      route
    ]);

  }



  /**
   * Logout current user
   */
  logout(): void {

    /*
     * Prevent localStorage access
     * during SSR.
     */
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }


    localStorage.removeItem(
      'medics_user'
    );


    this.router.navigate([
      '/login'
    ]);

  }

}