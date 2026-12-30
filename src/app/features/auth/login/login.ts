
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  // =====================================================
  // FORM DATA
  // =====================================================

  username = '';
  password = '';

  // =====================================================
  // UI STATES
  // =====================================================

  showPassword = false;
  isLoading = false;
  errorMessage = '';

  // =====================================================
  // LOGIN
  // =====================================================

  login(): void {

    // Prevent duplicate login requests.
    if (this.isLoading) {
      return;
    }

    this.errorMessage = '';

    const username = this.username.trim();
    const password = this.password;

    // Validate form.
    if (!username || !password) {
      this.errorMessage = 'Please enter username and password.';
      this.cdr.markForCheck();
      return;
    }

    this.isLoading = true;
    this.cdr.markForCheck();

    this.authService.login(
      username,
      password
    ).pipe(

      finalize(() => {
        this.isLoading = false;
        this.cdr.markForCheck();
      })

    ).subscribe({

      next: user => {

        if (!user) {
          this.errorMessage = 'Incorrect username or password.';
          this.cdr.markForCheck();
          return;
        }

        // Clear password after successful login.
        this.password = '';

        this.cdr.markForCheck();

        // Navigate to dashboard.
        this.router.navigate(['/dashboard']);

      },

      error: error => {

        console.error('MEDICS Login Error:', error);

        this.errorMessage = this.getLoginError(error);

        this.cdr.markForCheck();

      }

    });

  }

  // =====================================================
  // PASSWORD VISIBILITY
  // =====================================================

  togglePassword(): void {

    this.showPassword = !this.showPassword;

    this.cdr.markForCheck();

  }

  // =====================================================
  // LOGIN ERROR HANDLING
  // =====================================================

  private getLoginError(error: any): string {

    // Never expose backend authentication messages.
    if (
      error?.status === 400 ||
      error?.status === 401 ||
      error?.status === 403
    ) {
      return 'Incorrect username or password.';
    }

    // Server connection error.
    if (error?.status === 0) {
      return 'Unable to connect to MEDICS server. Please check your connection.';
    }

    // Generic error for other server responses.
    return 'Login failed. Please try again.';

  }

}
