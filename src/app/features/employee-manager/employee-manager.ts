
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { User } from '../../core/models/user';
import { Role } from '../../core/models/role';

import { UserManagementService } from '../../core/services/user-management.service';
import { RoleService } from '../../core/services/role.service';

@Component({
  selector: 'app-employee-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-manager.html',
  styleUrl: './employee-manager.css'
})
export class EmployeeManager {

  private readonly userService = inject(UserManagementService);
  private readonly roleService = inject(RoleService);

  // ==========================================
  // AVAILABLE ROLES
  // ==========================================

  get roles(): Role[] {
    return this.roleService.getRoles();
  }

  // ==========================================
  // EMPLOYEE LIST
  // ==========================================

  get employees(): User[] {
    return this.userService.users();
  }

  searchName = '';
  selectedStatus = 'all';
  selectedSignature = 'all';
  selectedPrivileges = 'all';

  currentPage = 1;
  pageSize = 10;

  // ==========================================
  // REGISTRATION MODAL
  // ==========================================

  showRegistrationModal = false;

  registrationError = '';
  registrationSuccess = '';

  employeeForm = this.emptyEmployeeForm();

  private emptyEmployeeForm() {
    return {
      username: '',
      firstName: '',
      middleName: '',
      lastName: '',
      phoneNumber: '',
      expiryTime: '',
      expiryFormat: 'Years',
      password: '',
      confirmPassword: '',
      photo: '',
      signature: '',
      roleId: null as number | null
    };
  }

  openRegistrationModal(): void {

    this.registrationError = '';
    this.registrationSuccess = '';

    this.employeeForm = this.emptyEmployeeForm();

    this.signatureDrawing = false;
    this.signatureHasContent = false;

    this.showRegistrationModal = true;
  }

  closeRegistrationModal(): void {

    this.showRegistrationModal = false;
    this.registrationError = '';
    this.signatureDrawing = false;
  }

  // ==========================================
  // REGISTRATION PHOTO UPLOAD
  // ==========================================

  onPhotoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {

      this.registrationError =
        'Please select a valid image file.';

      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      this.registrationError =
        'Photo size must not exceed 5 MB.';

      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {

      this.employeeForm.photo = String(reader.result);
      this.registrationError = '';

    };

    reader.onerror = () => {

      this.registrationError =
        'Unable to read the selected photo.';

    };

    reader.readAsDataURL(file);
  }

  removePhoto(): void {
    this.employeeForm.photo = '';
  }

  // ==========================================
  // SIGNATURE CAPTURE
  // ==========================================

  signatureDrawing = false;

  private signatureHasContent = false;

  startSignature(
    event: PointerEvent,
    canvas: HTMLCanvasElement
  ): void {

    const context = canvas.getContext('2d');

    if (!context) return;

    event.preventDefault();

    this.signatureDrawing = true;

    canvas.setPointerCapture(event.pointerId);

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    context.beginPath();

    context.moveTo(
      (event.clientX - rect.left) * scaleX,
      (event.clientY - rect.top) * scaleY
    );

    context.lineWidth = 2;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#123263';
  }

  drawSignature(
    event: PointerEvent,
    canvas: HTMLCanvasElement
  ): void {

    if (!this.signatureDrawing) return;

    const context = canvas.getContext('2d');

    if (!context) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    context.lineTo(
      (event.clientX - rect.left) * scaleX,
      (event.clientY - rect.top) * scaleY
    );

    context.stroke();

    this.signatureHasContent = true;
  }

  stopSignature(): void {
    this.signatureDrawing = false;
  }

  saveSignature(canvas: HTMLCanvasElement): void {

    if (!this.signatureHasContent) {

      this.registrationError =
        'Please draw the employee signature first.';

      return;
    }

    this.employeeForm.signature =
      canvas.toDataURL('image/png');

    this.registrationError = '';
  }

  clearSignature(canvas: HTMLCanvasElement): void {

    const context = canvas.getContext('2d');

    context?.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    this.employeeForm.signature = '';
    this.signatureHasContent = false;
    this.signatureDrawing = false;
    this.registrationError = '';
  }

  // ==========================================
  // REGISTER EMPLOYEE
  // ==========================================

  registerEmployee(): void {

    this.registrationError = '';
    this.registrationSuccess = '';

    const form = this.employeeForm;

    if (
      !form.username.trim() ||
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.phoneNumber.trim() ||
      !form.expiryTime.trim() ||
      !form.expiryFormat
    ) {

      this.registrationError =
        'Please fill in all required fields.';

      return;
    }

    const expiryValue = Number(form.expiryTime);

    if (
      !Number.isFinite(expiryValue) ||
      expiryValue <= 0
    ) {

      this.registrationError =
        'Expiry time must be greater than zero.';

      return;
    }

    if (
      this.userService.usernameExists(
        form.username.trim()
      )
    ) {

      this.registrationError =
        'This username is already registered.';

      return;
    }

    if (!form.password || !form.confirmPassword) {

      this.registrationError =
        'Password and Confirm Password are required.';

      return;
    }

    if (form.password !== form.confirmPassword) {

      this.registrationError =
        'Password and Confirm Password do not match.';

      return;
    }

    if (form.password.length < 8) {

      this.registrationError =
        'Password must contain at least 8 characters.';

      return;
    }

    // Validate selected role.
    if (form.roleId === null) {

      this.registrationError =
        'Please select an employee role.';

      return;
    }

    const selectedRole =
      this.roleService.getRoleById(Number(form.roleId));

    if (!selectedRole) {

      this.registrationError =
        'Selected role could not be found. Please select another role.';

      return;
    }

    const newEmployee: User = {

      id: this.userService.getNextUserId(),

      username: form.username.trim(),

      email: '',

      firstName: form.firstName.trim(),

      middleName:
        form.middleName.trim() || undefined,

      lastName: form.lastName.trim(),

      phoneNumber: form.phoneNumber.trim(),

      expiryTime: String(expiryValue),

      expiryFormat: form.expiryFormat,

      photo: form.photo || undefined,

      signature: form.signature || undefined,

      role: selectedRole,

      permissions: [],

      isActive: true
    };

    this.userService.addUser(newEmployee);

    // Password is not saved in browser localStorage.
    // Backend authentication is required for real login.

    this.registrationSuccess =
      `Employee registered successfully with the ${selectedRole.name} role.`;

    this.showRegistrationModal = false;

    this.clearFilters();
  }

  // ==========================================
  // EDIT EMPLOYEE MODAL
  // ==========================================

  showEditModal = false;

  editingEmployee: User | null = null;

  editError = '';

  editEmployeeForm = {
    username: '',
    firstName: '',
    middleName: '',
    lastName: '',
    phoneNumber: '',
    expiryTime: '',
    expiryFormat: 'Years',
    photo: '',
    signature: '',
    roleId: null as number | null
  };

  openEditEmployee(employee: User): void {

    this.editingEmployee = employee;

    this.editError = '';
    this.registrationSuccess = '';

    this.editEmployeeForm = {

      username: employee.username || '',

      firstName: employee.firstName || '',

      middleName: employee.middleName || '',

      lastName: employee.lastName || '',

      phoneNumber: employee.phoneNumber || '',

      expiryTime: employee.expiryTime || '',

      expiryFormat: employee.expiryFormat || 'Years',

      photo: employee.photo || '',

      signature: employee.signature || '',

      roleId: employee.role?.id ?? null
    };

    this.showEditModal = true;
  }

  closeEditModal(): void {

    this.showEditModal = false;

    this.editingEmployee = null;

    this.editError = '';
  }

  // ==========================================
  // SAVE EMPLOYEE CHANGES
  // ==========================================

  saveEmployeeChanges(): void {

    if (!this.editingEmployee) return;

    this.editError = '';

    const form = this.editEmployeeForm;

    if (
      !form.username.trim() ||
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.phoneNumber.trim() ||
      !form.expiryTime.trim() ||
      !form.expiryFormat
    ) {

      this.editError =
        'Please fill in all required fields.';

      return;
    }

    const expiryValue = Number(form.expiryTime);

    if (
      !Number.isFinite(expiryValue) ||
      expiryValue <= 0
    ) {

      this.editError =
        'Expiry time must be greater than zero.';

      return;
    }

    if (
      this.userService.usernameExists(
        form.username.trim(),
        this.editingEmployee.id
      )
    ) {

      this.editError =
        'This username is already registered.';

      return;
    }

    // Validate selected role.
    if (form.roleId === null) {

      this.editError =
        'Please select an employee role.';

      return;
    }

    const selectedRole =
      this.roleService.getRoleById(Number(form.roleId));

    if (!selectedRole) {

      this.editError =
        'Selected role could not be found. Please select another role.';

      return;
    }

    const updatedEmployee: User = {

      // Preserve all existing employee properties.
      ...this.editingEmployee,

      username: form.username.trim(),

      firstName: form.firstName.trim(),

      middleName:
        form.middleName.trim() || undefined,

      lastName: form.lastName.trim(),

      phoneNumber: form.phoneNumber.trim(),

      expiryTime: String(expiryValue),

      expiryFormat: form.expiryFormat,

      photo: form.photo || undefined,

      signature: form.signature || undefined,

      // Update employee role.
      role: selectedRole
    };

    this.userService.updateUser(updatedEmployee);

    this.registrationSuccess =
      `Employee information updated successfully. Role: ${selectedRole.name}.`;

    this.closeEditModal();
  }

  // ==========================================
  // EDIT EMPLOYEE PHOTO
  // ==========================================

  onEditPhotoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {

      this.editError =
        'Please select a valid image file.';

      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      this.editError =
        'Photo size must not exceed 5 MB.';

      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {

      this.editEmployeeForm.photo = String(reader.result);
      this.editError = '';

    };

    reader.onerror = () => {

      this.editError =
        'Unable to read the selected photo.';

    };

    reader.readAsDataURL(file);
  }

  removeEditPhoto(): void {
    this.editEmployeeForm.photo = '';
  }

  // ==========================================
  // ACTIVATE / DEACTIVATE EMPLOYEE
  // ==========================================

  toggleEmployeeStatus(): void {

    if (!this.editingEmployee) return;

    if (this.editingEmployee.id === 1) {

      this.editError =
        'The default System Administrator cannot be deactivated.';

      return;
    }

    const currentlyActive =
      this.editingEmployee.isActive;

    const action = currentlyActive
      ? 'deactivate'
      : 'activate';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${this.getFullName(this.editingEmployee)}?`
    );

    if (!confirmed) return;

    const updatedEmployee: User = {

      ...this.editingEmployee,

      isActive: !currentlyActive
    };

    this.userService.updateUser(updatedEmployee);

    this.editingEmployee = updatedEmployee;

    this.registrationSuccess = currentlyActive
      ? 'Employee deactivated successfully.'
      : 'Employee activated successfully.';

    this.editError = '';
  }

  // ==========================================
  // FILTERING
  // ==========================================

  get filteredEmployees(): User[] {

    const search =
      this.searchName.trim().toLowerCase();

    return this.employees.filter(user => {

      const fullName =
        this.getFullName(user).toLowerCase();

      const matchesName =
        !search || fullName.includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        (
          this.selectedStatus === 'active' &&
          user.isActive
        ) ||
        (
          this.selectedStatus === 'inactive' &&
          !user.isActive
        );

      const hasSignature = !!user.signature;

      const matchesSignature =
        this.selectedSignature === 'all' ||
        (
          this.selectedSignature === 'yes' &&
          hasSignature
        ) ||
        (
          this.selectedSignature === 'no' &&
          !hasSignature
        );

      const hasPrivileges =
        !!user.role ||
        (user.permissions?.length ?? 0) > 0;

      const matchesPrivileges =
        this.selectedPrivileges === 'all' ||
        (
          this.selectedPrivileges === 'assigned' &&
          hasPrivileges
        ) ||
        (
          this.selectedPrivileges === 'not-assigned' &&
          !hasPrivileges
        );

      return (
        matchesName &&
        matchesStatus &&
        matchesSignature &&
        matchesPrivileges
      );
    });
  }

  // ==========================================
  // TABLE DISPLAY
  // ==========================================

  getFullName(user: User): string {

    return [
      user.firstName,
      user.middleName,
      user.lastName
    ]
      .filter(Boolean)
      .join(' ');
  }

  getEmployeeType(user: User): string {

    return (
      user.employeeType ||
      user.designation ||
      'Not specified'
    );
  }

  getEmployeeNumber(user: User): string {

    return (
      user.employeeNumber ||
      user.checkNumber ||
      '—'
    );
  }

  getEmployeeTitle(user: User): string {

    return (
      user.jobTitle ||
      user.title ||
      '—'
    );
  }

  getUniqueIdentifier(user: User): string {

    return (
      user.uniqueIdentifier ||
      user.pfNumber ||
      user.mctNumber ||
      '—'
    );
  }

  getRoleName(user: User): string {

    return user.role?.name || 'Not Assigned';
  }

  // ==========================================
  // PAGINATION
  // ==========================================

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(
        this.filteredEmployees.length / this.pageSize
      )
    );
  }

  get paginatedEmployees(): User[] {

    const startIndex =
      (this.currentPage - 1) * this.pageSize;

    return this.filteredEmployees.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  get pageNumbers(): number[] {

    const pages: number[] = [];

    const start = Math.max(
      1,
      this.currentPage - 2
    );

    const end = Math.min(
      this.totalPages,
      start + 4
    );

    for (
      let page = start;
      page <= end;
      page++
    ) {
      pages.push(page);
    }

    return pages;
  }

  get firstRecord(): number {

    return this.filteredEmployees.length
      ? (this.currentPage - 1) * this.pageSize + 1
      : 0;
  }

  get lastRecord(): number {

    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredEmployees.length
    );
  }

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

  goToPage(page: number): void {

    if (
      page >= 1 &&
      page <= this.totalPages
    ) {
      this.currentPage = page;
    }
  }

  previousPage(): void {
    this.goToPage(this.currentPage - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }

  firstPage(): void {
    this.goToPage(1);
  }

  lastPage(): void {
    this.goToPage(this.totalPages);
  }

  // ==========================================
  // EXPORT EMPLOYEES TO CSV / EXCEL
  // ==========================================

  exportExcel(): void {

    const headers = [

      'S/N',
      'Employee Name',
      'Username',
      'Phone Number',
      'Expiry Time',
      'Expiry Format',
      'Status',
      'Role'
    ];

    const rows = this.filteredEmployees.map(
      (user, index) => [

        index + 1,

        this.getFullName(user),

        user.username || '',

        user.phoneNumber || '',

        user.expiryTime || '',

        user.expiryFormat || '',

        user.isActive ? 'Active' : 'Inactive',

        this.getRoleName(user)
      ]
    );

    const escapeCsv = (value: unknown): string => {

      const text = String(value ?? '');

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent = [

      headers.map(escapeCsv).join(','),

      ...rows.map(
        row => row.map(escapeCsv).join(',')
      )

    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      {
        type: 'text/csv;charset=utf-8;'
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download = 'MEDICS_Employee_List.csv';

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  }

}
