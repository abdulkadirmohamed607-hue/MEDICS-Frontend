import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { TopbarComponent } from '../../shared/components/topbar/topbar';

@Component({
  selector: 'app-user-management',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TopbarComponent
  ],

  templateUrl: './user-management.html',
  styleUrl: './user-management.css'
})
export class UserManagement {

  constructor(
    private readonly router: Router
  ) {}

  // GO TO DASHBOARD
  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

}