import { Permission } from './permission';
import { Role } from './role';


export interface User {

  id: number;

  firstName: string;

  lastName: string;

  email: string;

  role: Role;

  isActive: boolean;

  /*
   * Permissions manually assigned to this user
   * by an Administrator.
   */
  permissions?: Permission[];

}