
import { Permission } from './permission';
import { Role } from './role';

export interface User {
  id: number;

  // Login details
  username?: string;
  email: string;

  // Personal details
  firstName: string;
  middleName?: string;
  lastName: string;

  // Employment details
  employeeType?: string;
  employeeNumber?: string;
  checkNumber?: string;
  title?: string;
  jobTitle?: string;
  jobCode?: string;
  uniqueIdentifier?: string;
  pfNumber?: string;
  mctNumber?: string;
  kada?: string;
  designation?: string;
  department?: string;
  subDepartment?: string;
  branch?: string;
  doctorLicense?: string;
  phoneNumber?: string;

  // Additional details
  expiryTime?: string;
  expiryFormat?: string;
  photo?: string;
  signature?: string;
  emergencyContacts?: string[];

  // Access control
  // Role is optional until assigned by an administrator.
  role?: Role;
  permissions?: Permission[];

  // Account status
  isActive: boolean;
}
