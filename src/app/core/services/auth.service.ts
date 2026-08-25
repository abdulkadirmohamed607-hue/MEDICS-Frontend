import {
  Injectable,
  signal,
  computed
} from '@angular/core';

import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // =========================================================
  // TEMPORARY FRONTEND USER
  // =========================================================

  private readonly currentUser =
    signal<User | null>({

      id: 1,

      firstName:
        'System',

      lastName:
        'Administrator',

      email:
        'admin@medics.com',

      role: {

        id: 1,

        name: 'Admin',

        description:
          'Full system administrator.',

        permissions: []

      },

      permissions: [],

      isActive: true

    });


  readonly user =
    computed(
      () => this.currentUser()
    );


  // =========================================================
  // GET CURRENT USER
  // =========================================================

  getCurrentUser():
    User | null {

    return this.currentUser();

  }


  // =========================================================
  // AUTHENTICATED
  // =========================================================

  isAuthenticated(): boolean {

    return this.currentUser() !== null;

  }


  // =========================================================
  // SET USER
  // =========================================================

  setUser(
    user: User
  ): void {

    this.currentUser.set(user);

  }


  // =========================================================
  // LOGOUT
  // =========================================================

  logout(): void {

    this.currentUser.set(null);

  }

}