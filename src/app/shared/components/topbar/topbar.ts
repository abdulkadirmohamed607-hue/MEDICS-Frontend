import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css'
})
export class TopbarComponent {

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  userMenuOpen = false;

  get currentUser() {
    return this.authService.user();
  }

  get displayName(): string {
    const user: any = this.currentUser;

    if (!user) {
      return 'System User';
    }

    const fullName = [
      user.firstName,
      user.lastName
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    return (
      fullName ||
      user.full_name ||
      user.name ||
      user.username ||
      'System User'
    );
  }

  get displayRole(): string {
    const user: any = this.currentUser;

    if (!user) {
      return 'User';
    }

    const role = user.role;

    // Role ikirudishwa kama string
    if (typeof role === 'string' && role.trim()) {
      return role;
    }

    // Role ikirudishwa kama object
    if (role && typeof role === 'object') {
      return (
        role.name ||
        role.role_name ||
        role.title ||
        role.label ||
        'User'
      );
    }

    // Alternative fields kutoka API
    return (
      user.role_name ||
      user.roleName ||
      user.group_name ||
      user.group ||
      'User'
    );
  }

  get userInitial(): string {
    return this.displayName.charAt(0).toUpperCase();
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  openProfile(): void {
    this.closeUserMenu();
  }

  changePassword(): void {
    this.closeUserMenu();
  }

  logout(): void {
    this.closeUserMenu();

    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      },
      error: error => {
        console.error('MEDICS Logout Error:', error);
        this.router.navigate(['/login']);
      }
    });
  }
}