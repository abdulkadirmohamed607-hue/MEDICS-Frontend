import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface DemoUser {
  username: string;
  password: string;
  role: 'Admin' | 'Manager' | 'Dispenser';
}

@Component({
  selector: 'app-login',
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

  constructor(private router: Router) {}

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

      const user = this.demoUsers.find(
        account =>
          account.username === username &&
          account.password === password
      );

      if (!user) {

        this.isLoading = false;

        this.errorMessage =
          'Invalid username or password.';

        return;
      }

      /*
       * DEMO SESSION
       * This will later be replaced by
       * real backend authentication.
       */

      localStorage.setItem(
        'medics_user',
        JSON.stringify({
          username: user.username,
          role: user.role
        })
      );

      this.isLoading = false;

      this.router.navigate(['/dashboard']);

    }, 700);
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

}