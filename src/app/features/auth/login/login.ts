
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface DemoUser {
  username: string;
  password: string;
  role: 'Admin' | 'Manager' | 'Dispenser';
}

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

  demoUsers: DemoUser[] = [
    {
      username: 'admin',
      password: 'admin123',
      role: 'Admin'
    },
    {
      username: 'manager',
      password: 'manager123',
      role: 'Manager'
    },
    {
      username: 'dispenser',
      password: 'dispense123',
      role: 'Dispenser'
    }
  ];

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  login(): void {

    this.errorMessage = '';

    const username = this.username.trim().toLowerCase();
    const password = this.password;

    if (!username || !password) {
      this.errorMessage = 'Please enter username and password.';
      return;
    }

    this.isLoading = true;

    setTimeout(() => {

      const demoUser = this.demoUsers.find(
        account =>
          account.username === username &&
          account.password === password
      );

      if (!demoUser) {
        this.isLoading = false;
        this.errorMessage = 'Invalid username or password.';
        return;
      }

      const success = this.authService.login(
        demoUser.username,
        demoUser.password
      );

      this.isLoading = false;

      if (!success) {
        this.errorMessage = 'Unable to create user session.';
        return;
      }

      this.router.navigate(['/dashboard']);

    }, 700);
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

}
