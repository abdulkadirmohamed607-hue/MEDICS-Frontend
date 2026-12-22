import { Component } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TopbarComponent
  ],
  templateUrl: './pos.html',
  styleUrl: './pos.css'
})
export class Pos {
  constructor(private router: Router) {}

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}
