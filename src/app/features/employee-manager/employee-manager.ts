
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  inject,
  PLATFORM_ID
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { User } from '../../core/models/user';
import { Role } from '../../core/models/role';

import { UserManagementService } from '../../core/services/user-management.service';
import { RoleService } from '../../core/services/role.service';

// =========================================================
// TYPES
// =========================================================

interface EmployeeView extends Omit<User, 'expiryTime'> {
  middleName?: string;
  photo?: string;
  signature?: string;
  expiryTime?: string;
  expiryFormat?: string;
}

interface EmployeeForm {
  username: string;
  email: string;
  firstName: string;
  middleName: string;
  lastName: string;
  phoneNumber: string;
  expiryTime: number | null;
  expiryFormat: string;
  roleId: number | null;
  photo: string;
  signature: string;
  password: string;
  confirmPassword: string;
}

interface EditEmployeeForm {
  username: string;
  email: string;
  firstName: string;
  middleName: string;
  lastName: string;
  phoneNumber: string;
  expiryTime: number | null;
  expiryFormat: string;
  roleId: number | null;
  photo: string;
  password: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-employee-manager',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './employee-manager.html',
  styleUrl: './employee-manager.css'
})
export class EmployeeManager {

  private readonly userService = inject(UserManagementService);
  private readonly roleService = inject(RoleService);
  private readonly platformId = inject(PLATFORM_ID);

  // =========================================================
  // DATA
  // =========================================================

  get employees(): EmployeeView[] {
    return this.userService.users() as EmployeeView[];
  }

  get roles(): Role[] {
    return this.roleService.getRoles();
  }

  editingEmployee: EmployeeView | null = null;

  // =========================================================
  // MODALS
  // =========================================================

  showRegistrationModal = false;
  showEditModal = false;

  // =========================================================
  // LOADING STATES
  // =========================================================

  registrationLoading = false;
  editLoading = false;

  // =========================================================
  // MESSAGES
  // =========================================================

  registrationSuccess = '';
  registrationError = '';
  editError = '';

  // =========================================================
  // REGISTRATION FORM
  // =========================================================

  employeeForm: EmployeeForm = this.createEmptyEmployeeForm();

  private createEmptyEmployeeForm(): EmployeeForm {
    return {
      username: '',
      email: '',
      firstName: '',
      middleName: '',
      lastName: '',
      phoneNumber: '',
      expiryTime: null,
      expiryFormat: 'Days',
      roleId: null,
      photo: '',
      signature: '',
      password: '',
      confirmPassword: ''
    };
  }

  // =========================================================
  // EDIT FORM
  // =========================================================

  editEmployeeForm: EditEmployeeForm = this.createEmptyEditForm();

  private createEmptyEditForm(): EditEmployeeForm {
    return {
      username: '',
      email: '',
      firstName: '',
      middleName: '',
      lastName: '',
      phoneNumber: '',
      expiryTime: null,
      expiryFormat: 'Days',
      roleId: null,
      photo: '',
      password: '',
      confirmPassword: ''
    };
  }

  // =========================================================
  // FILTERS
  // =========================================================

  searchName = '';
  selectedStatus = 'all';
  selectedSignature = 'all';
  selectedPrivileges = 'all';

  // =========================================================
  // PAGINATION
  // =========================================================

  currentPage = 1;
  pageSize = 10;

  get filteredEmployees(): EmployeeView[] {

    let result = [...this.employees];

    const search = this.searchName.trim().toLowerCase();

    if (search) {
      result = result.filter(employee => {

        const fullName = this.getFullName(employee).toLowerCase();
        const username = (employee.username ?? '').toLowerCase();
        const employeeId = String(employee.id);

        return (
          fullName.includes(search) ||
          username.includes(search) ||
          employeeId.includes(search)
        );
      });
    }

    if (this.selectedStatus === 'active') {
      result = result.filter(employee => employee.isActive);
    } else if (this.selectedStatus === 'inactive') {
      result = result.filter(employee => !employee.isActive);
    }

    if (this.selectedSignature === 'yes') {
      result = result.filter(employee => !!employee.signature);
    } else if (this.selectedSignature === 'no') {
      result = result.filter(employee => !employee.signature);
    }

    if (this.selectedPrivileges === 'assigned') {
      result = result.filter(employee =>
        !!employee.role &&
        (employee.role.permissions?.length ?? 0) > 0
      );
    } else if (this.selectedPrivileges === 'not-assigned') {
      result = result.filter(employee =>
        !employee.role ||
        (employee.role.permissions?.length ?? 0) === 0
      );
    }

    return result;
  }

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredEmployees.length / this.pageSize)
    );
  }

  get paginatedEmployees(): EmployeeView[] {

    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredEmployees.slice(
      start,
      start + this.pageSize
    );
  }

  get firstRecord(): number {
    return this.filteredEmployees.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastRecord(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredEmployees.length
    );
  }

  get pageNumbers(): number[] {

    const total = this.totalPages;
    const pages: number[] = [];

    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(total, this.currentPage + 2);

    for (let page = start; page <= end; page++) {
      pages.push(page);
    }

    return pages;
  }

  // =========================================================
  // SIGNATURE DRAWING
  // =========================================================

  private signatureDrawing = false;
  private signatureHasContent = false;

  // =========================================================
  // FILTER METHODS
  // =========================================================

  onFilterChange(): void {
    this.currentPage = 1;
  }

  clearFilters(): void {

    this.searchName = '';
    this.selectedStatus = 'all';
    this.selectedSignature = 'all';
    this.selectedPrivileges = 'all';

    this.currentPage = 1;
  }

  // =========================================================
  // PAGINATION METHODS
  // =========================================================

  firstPage(): void {
    this.currentPage = 1;
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  lastPage(): void {
    this.currentPage = this.totalPages;
  }

  goToPage(page: number): void {

    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // =========================================================
  // EMPLOYEE DISPLAY HELPERS
  // =========================================================

  getFullName(employee: EmployeeView): string {

    return [
      employee.firstName,
      employee.middleName,
      employee.lastName
    ]
      .filter(value => !!value?.trim())
      .join(' ');
  }

  getRoleName(employee: EmployeeView): string {
    return employee.role?.name || 'Not Assigned';
  }

  // =========================================================
  // REGISTRATION MODAL
  // =========================================================

  openRegistrationModal(): void {

    this.employeeForm = this.createEmptyEmployeeForm();

    this.registrationError = '';
    this.registrationSuccess = '';

    this.signatureDrawing = false;
    this.signatureHasContent = false;

    this.showRegistrationModal = true;
  }

  closeRegistrationModal(): void {

    if (this.registrationLoading) {
      return;
    }

    this.showRegistrationModal = false;
    this.registrationError = '';
  }

  // =========================================================
  // REGISTER EMPLOYEE
  // =========================================================

  async registerEmployee(): Promise<void> {

    if (this.registrationLoading) {
      return;
    }

    this.registrationError = '';
    this.registrationSuccess = '';

    const form = this.employeeForm;

    const username = form.username.trim();
    const email = form.email.trim();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const phoneNumber = form.phoneNumber.trim();

    if (
      !username ||
      !email ||
      !firstName ||
      !lastName ||
      !phoneNumber
    ) {
      this.registrationError =
        'Please fill in all required employee information.';
      return;
    }

    if (this.userService.usernameExists(username)) {
      this.registrationError =
        'This username is already registered.';
      return;
    }

    if (
      form.expiryTime === null ||
      Number(form.expiryTime) <= 0
    ) {
      this.registrationError =
        'Please enter a valid expiry time.';
      return;
    }

    if (!form.roleId) {
      this.registrationError =
        'Please select an employee role.';
      return;
    }

    if (form.password.length < 8) {
      this.registrationError =
        'Password must contain at least 8 characters.';
      return;
    }

    if (form.password !== form.confirmPassword) {
      this.registrationError =
        'Passwords do not match.';
      return;
    }

    const selectedRole = this.roleService.getRoleById(
      Number(form.roleId)
    );

    if (!selectedRole) {
      this.registrationError =
        'The selected role could not be found. Please refresh roles and try again.';
      return;
    }

    this.registrationLoading = true;

    try {

      const payload = {
        username,
        email,
        first_name: firstName,
        last_name: lastName,
        password: form.password
      };

      await this.userService.addUser(
        payload,
        Number(form.roleId)
      );

      this.registrationSuccess =
        `${firstName} ${lastName} has been registered successfully.`;

      this.showRegistrationModal = false;

      this.employeeForm = this.createEmptyEmployeeForm();

      await this.userService.loadUsers();

      this.currentPage = 1;

    } catch (error: unknown) {

      console.error('Employee registration failed:', error);

      this.registrationError = this.getApiErrorMessage(
        error,
        'Unable to register employee. Please try again.'
      );

    } finally {

      this.registrationLoading = false;

    }
  }

  // =========================================================
  // OPEN EDIT EMPLOYEE
  // =========================================================

  openEditEmployee(employee: EmployeeView): void {

    this.editingEmployee = employee;

    this.editEmployeeForm = {
      username: employee.username ?? '',
      email: employee.email ?? '',
      firstName: employee.firstName ?? '',
      middleName: employee.middleName ?? '',
      lastName: employee.lastName ?? '',
      phoneNumber: employee.phoneNumber ?? '',
      expiryTime: employee.expiryTime
        ? Number(employee.expiryTime)
        : null,
      expiryFormat: employee.expiryFormat ?? 'Days',
      roleId: employee.role?.id ?? null,
      photo: employee.photo ?? '',
      password: '',
      confirmPassword: ''
    };

    this.editError = '';
    this.showEditModal = true;
  }

  closeEditModal(): void {

    if (this.editLoading) {
      return;
    }

    this.showEditModal = false;
    this.editError = '';
    this.editingEmployee = null;
    this.editEmployeeForm = this.createEmptyEditForm();
  }

  // =========================================================
  // SAVE EMPLOYEE CHANGES
  // =========================================================

  async saveEmployeeChanges(): Promise<void> {

    if (this.editLoading || !this.editingEmployee) {
      return;
    }

    this.editError = '';

    const form = this.editEmployeeForm;
    const original = this.editingEmployee;

    const username = form.username.trim();
    const email = form.email.trim();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();

    if (!username || !firstName || !lastName) {
      this.editError =
        'Username, first name and last name are required.';
      return;
    }

    if (!email) {
      this.editError = 'Email is required.';
      return;
    }

    if (
      this.userService.usernameExists(username, original.id)
    ) {
      this.editError =
        'This username is already used by another employee.';
      return;
    }

    if (!form.roleId) {
      this.editError = 'Please select an employee role.';
      return;
    }

    const selectedRole = this.roleService.getRoleById(
      Number(form.roleId)
    );

    if (!selectedRole) {
      this.editError =
        'The selected role could not be found. Please refresh roles and try again.';
      return;
    }

    // =====================================================
    // PASSWORD VALIDATION
    // =====================================================

    const password = form.password;
    const confirmPassword = form.confirmPassword;

    if (password || confirmPassword) {

      if (password.length < 8) {
        this.editError =
          'Password must contain at least 8 characters.';
        return;
      }

      if (password !== confirmPassword) {
        this.editError =
          'Password and confirmation password do not match.';
        return;
      }
    }

    this.editLoading = true;

    try {

      const updatedUser: User = {
        ...original,
        username,
        email,
        firstName,
        lastName,
        phoneNumber: form.phoneNumber.trim(),
        isActive: original.isActive
      } as User;

      // Password is sent only when a new password is entered.
      await this.userService.updateUser(
        updatedUser,
        Number(form.roleId),
        password || undefined
      );

      await this.userService.loadUsers();

      this.showEditModal = false;
      this.editingEmployee = null;
      this.editEmployeeForm = this.createEmptyEditForm();

      this.registrationSuccess =
        `${firstName} ${lastName} has been updated successfully.`;

    } catch (error: unknown) {

      console.error('Employee update failed:', error);

      this.editError = this.getApiErrorMessage(
        error,
        'Unable to update employee information.'
      );

    } finally {

      this.editLoading = false;

    }
  }

  // =========================================================
  // ACTIVATE / DEACTIVATE EMPLOYEE
  // =========================================================

  async toggleEmployeeStatus(): Promise<void> {

    if (this.editLoading || !this.editingEmployee) {
      return;
    }

    const employee = this.editingEmployee;
    const newStatus = !employee.isActive;

    const action = newStatus ? 'activate' : 'deactivate';

    const confirmed = isPlatformBrowser(this.platformId)
      ? window.confirm(
          `Are you sure you want to ${action} ${this.getFullName(employee)}?`
        )
      : false;

    if (!confirmed) {
      return;
    }

    this.editLoading = true;
    this.editError = '';

    try {

      const updatedUser: User = {
        ...employee,
        isActive: newStatus
      } as User;

      await this.userService.updateUser(updatedUser);

      await this.userService.loadUsers();

      const refreshedEmployee = this.userService.getUserById(
        employee.id
      );

      if (refreshedEmployee) {
        this.editingEmployee = refreshedEmployee as EmployeeView;
      }

      this.registrationSuccess =
        `${this.getFullName(employee)} has been ${action}d successfully.`;

    } catch (error: unknown) {

      console.error('Employee status update failed:', error);

      this.editError = this.getApiErrorMessage(
        error,
        `Unable to ${action} employee.`
      );

    } finally {

      this.editLoading = false;

    }
  }

  // =========================================================
  // PHOTO UPLOAD - REGISTRATION
  // =========================================================

  onPhotoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.registrationError =
        'Please select a valid image file.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.registrationError =
        'Image size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    this.readImageFile(file, image => {
      this.employeeForm.photo = image;
      this.registrationError = '';
    });

    input.value = '';
  }

  removePhoto(): void {
    this.employeeForm.photo = '';
  }

  // =========================================================
  // PHOTO UPLOAD - EDIT
  // =========================================================

  onEditPhotoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.editError =
        'Please select a valid image file.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.editError =
        'Image size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    this.readImageFile(file, image => {
      this.editEmployeeForm.photo = image;
      this.editError = '';
    });

    input.value = '';
  }

  removeEditPhoto(): void {
    this.editEmployeeForm.photo = '';
  }

  // =========================================================
  // READ IMAGE FILE
  // =========================================================

  private readImageFile(
    file: File,
    callback: (result: string) => void
  ): void {

    const reader = new FileReader();

    reader.onload = () => {

      if (typeof reader.result === 'string') {
        callback(reader.result);
      }

    };

    reader.onerror = () => {

      this.registrationError =
        'Unable to read the selected image.';

    };

    reader.readAsDataURL(file);
  }

  // =========================================================
  // SIGNATURE - START DRAWING
  // =========================================================

  startSignature(
    event: PointerEvent,
    canvas: HTMLCanvasElement
  ): void {

    event.preventDefault();

    const context = canvas.getContext('2d');

    if (!context) {
      return;
    }

    this.signatureDrawing = true;
    this.signatureHasContent = true;

    const position = this.getCanvasPosition(event, canvas);

    context.beginPath();
    context.moveTo(position.x, position.y);

    context.lineWidth = 2.5;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#123263';

    if (canvas.setPointerCapture) {
      canvas.setPointerCapture(event.pointerId);
    }
  }

  // =========================================================
  // SIGNATURE - DRAW
  // =========================================================

  drawSignature(
    event: PointerEvent,
    canvas: HTMLCanvasElement
  ): void {

    if (!this.signatureDrawing) {
      return;
    }

    const context = canvas.getContext('2d');

    if (!context) {
      return;
    }

    const position = this.getCanvasPosition(event, canvas);

    context.lineTo(position.x, position.y);
    context.stroke();
  }

  // =========================================================
  // SIGNATURE - STOP
  // =========================================================

  stopSignature(): void {
    this.signatureDrawing = false;
  }

  // =========================================================
  // SIGNATURE - SAVE
  // =========================================================

  saveSignature(canvas: HTMLCanvasElement): void {

    if (!this.signatureHasContent) {
      this.registrationError =
        'Please draw the employee signature first.';
      return;
    }

    this.employeeForm.signature = canvas.toDataURL('image/png');
    this.registrationError = '';
  }

  // =========================================================
  // SIGNATURE - CLEAR
  // =========================================================

  clearSignature(canvas: HTMLCanvasElement): void {

    const context = canvas.getContext('2d');

    if (context) {
      context.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );
    }

    this.signatureDrawing = false;
    this.signatureHasContent = false;

    this.employeeForm.signature = '';
    this.registrationError = '';
  }

  // =========================================================
  // CANVAS POSITION
  // =========================================================

  private getCanvasPosition(
    event: PointerEvent,
    canvas: HTMLCanvasElement
  ): { x: number; y: number } {

    const rect = canvas.getBoundingClientRect();

    const scaleX = rect.width > 0
      ? canvas.width / rect.width
      : 1;

    const scaleY = rect.height > 0
      ? canvas.height / rect.height
      : 1;

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  // =========================================================
  // EXPORT EMPLOYEES
  // =========================================================

  exportExcel(): void {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const headers = [
      'Employee ID',
      'First Name',
      'Middle Name',
      'Last Name',
      'Username',
      'Email',
      'Phone Number',
      'Role',
      'Expiry Time',
      'Expiry Format',
      'Signature',
      'Status'
    ];

    const rows = this.filteredEmployees.map(employee => [
      employee.id,
      employee.firstName ?? '',
      employee.middleName ?? '',
      employee.lastName ?? '',
      employee.username ?? '',
      employee.email ?? '',
      employee.phoneNumber ?? '',
      this.getRoleName(employee),
      employee.expiryTime ?? '',
      employee.expiryFormat ?? '',
      employee.signature ? 'Available' : 'Not Available',
      employee.isActive ? 'Active' : 'Inactive'
    ]);

    const escapeCsv = (value: unknown): string => {

      const text = String(value ?? '').replace(/"/g, '""');

      return `"${text}"`;
    };

    const csv = [
      headers.map(escapeCsv).join(','),
      ...rows.map(row =>
        row.map(escapeCsv).join(',')
      )
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;

    link.download =
      `MEDICS_Employees_${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // =========================================================
  // API ERROR MESSAGE
  // =========================================================

  private getApiErrorMessage(
    error: unknown,
    fallback: string
  ): string {

    const err = error as {
      message?: string;
      error?: Record<string, unknown> | string;
    };

    const data = err?.error;

    if (typeof data === 'string') {
      return data;
    }

    if (data && typeof data === 'object') {

      if (data['detail']) {
        return String(data['detail']);
      }

      if (data['message']) {
        return String(data['message']);
      }

      const messages: string[] = [];

      for (const [field, value] of Object.entries(data)) {

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }

      }

      if (messages.length > 0) {
        return messages.join(' | ');
      }
    }

    return err?.message || fallback;
  }
}
