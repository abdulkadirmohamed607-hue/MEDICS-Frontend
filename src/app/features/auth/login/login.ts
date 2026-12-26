
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  username = '';
  password = '';

  showPassword = false;
  isLoading = false;
  errorMessage = '';

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  login(): void {

    this.errorMessage = '';

    const username = this.username.trim();
    const password = this.password;

    if (!username || !password) {
      this.errorMessage = 'Please enter username and password.';
      return;
    }

    this.isLoading = true;

    this.authService.login(username, password).subscribe({

      next: success => {

        this.isLoading = false;

        if (!success) {
          this.errorMessage = 'Invalid username or password.';
          return;
        }

        this.router.navigate(['/dashboard']);
      },

      error: error => {

        this.isLoading = false;

        console.error('MEDICS Login Error:', error);

        this.errorMessage =
          'Unable to connect to MEDICS server. Please try again.';
      }
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }
}
