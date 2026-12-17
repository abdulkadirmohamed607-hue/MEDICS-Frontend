
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
  ],
  templateUrl: './pos.html',
  styleUrl: './pos.css'
})
export class Pos {
  userMenuOpen = false;

  constructor(private router: Router) {}

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

 goToDashboard(): void {
  this.router.navigate(['/dashboard']);
}

  logout(): void {
    this.closeUserMenu();
    this.router.navigate(['/login']);
  }
}
