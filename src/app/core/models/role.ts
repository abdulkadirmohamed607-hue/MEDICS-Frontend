import { Permission } from './permission';

export interface Role {

  id: number;

  name:
    'Admin'
    | 'Manager'
    | 'Dispenser';

  description: string;

  permissions: Permission[];

}