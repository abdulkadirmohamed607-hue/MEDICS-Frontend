
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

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

  constructor(private router: Router) {}

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  goToDashboard(): void {
    this.closeUserMenu();
    this.router.navigate(['/dashboard']);
  }

  logout(): void {
    this.closeUserMenu();
    this.router.navigate(['/login']);
  }
}
