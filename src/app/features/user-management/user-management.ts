
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-user-management',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
  ],

  templateUrl: './user-management.html',
  styleUrl: './user-management.css'
})
export class UserManagement {

  userMenuOpen = false;

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  // =========================================================
  // TOGGLE USER MENU
  // =========================================================

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  // =========================================================
  // CLOSE USER MENU
  // =========================================================

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  // =========================================================
  // GO TO DASHBOARD
  // =========================================================

  goToDashboard(): void {
    this.closeUserMenu();

    this.router.navigate(['/dashboard']);
  }

  // =========================================================
  // LOGOUT
  // =========================================================

  logout(): void {
    this.closeUserMenu();

    this.authService.logout();

    this.router.navigate(['/login']);
  }

}
