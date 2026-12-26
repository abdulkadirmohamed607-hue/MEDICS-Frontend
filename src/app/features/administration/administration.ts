
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { ApiService } from '../../core/services/api.service';

interface AdminModule {
  title: string;
  description: string;
  icon: string;
  color: string;
}

interface SettingCategory {
  key: string;
  label: string;
  singular: string;
  icon: string;
  description: string;
}

interface SettingRecord {
  id: number;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
}

interface AuditLog {
  id: number;
  action: string;
  module: string;
  description: string;
  performedBy: string;
  date: string;
  type: 'create' | 'update' | 'delete' | 'status' | 'settings';
}

interface AuditApiResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results?: any[];
}

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TopbarComponent],
  templateUrl: './administration.html',
  styleUrl: './administration.css'
})
export class Administration implements OnInit {

  username = 'Administrator';

  activeModule: 'dashboard' | 'system' | 'pharmacy' | 'audit' = 'dashboard';

  settingsMenuOpen = false;
  selectedCategory = 'transactionTypes';

  searchTerm = '';
  auditSearchTerm = '';

  showForm = false;
  editingId: number | null = null;

  formName = '';
  formDescription = '';
  formError = '';
  successMessage = '';

  private readonly storageKey = 'medics_system_settings_v1';
  private readonly pharmacyStorageKey = 'medics_pharmacy_settings_v1';

  // Audit Logs API state
  auditLoading = false;
  auditError = '';
  private auditTotalCount = 0;
  private auditRequestId = 0;

  adminModules: AdminModule[] = [
    {
      title: 'Pharmacy Settings',
      description: 'Configure pharmacy information and preferences.',
      icon: 'bi-hospital',
      color: 'blue'
    },
    {
      title: 'Audit Logs',
      description: 'Monitor important activities performed in the system.',
      icon: 'bi-clock-history',
      color: 'purple'
    },
    {
      title: 'System Settings',
      description: 'Manage general system configuration and preferences.',
      icon: 'bi-gear',
      color: 'orange'
    }
  ];

  categories: SettingCategory[] = [
    {
      key: 'transactionTypes',
      label: 'Transaction Types',
      singular: 'Transaction Type',
      icon: 'bi-arrow-left-right',
      description: 'Manage available transaction types.'
    },
    {
      key: 'sponsors',
      label: 'Sponsors',
      singular: 'Sponsor',
      icon: 'bi-people',
      description: 'Manage insurance companies and sponsors.'
    },
    {
      key: 'medicineCategories',
      label: 'Medicine Categories',
      singular: 'Medicine Category',
      icon: 'bi-capsule',
      description: 'Manage medicine classification categories.'
    },
    {
      key: 'dispensingLocations',
      label: 'Dispensing Locations',
      singular: 'Dispensing Location',
      icon: 'bi-geo-alt',
      description: 'Manage medicine dispensing locations.'
    },
    {
      key: 'subDepartments',
      label: 'Sub Departments',
      singular: 'Sub Department',
      icon: 'bi-diagram-3',
      description: 'Manage pharmacy sub departments.'
    },
    {
      key: 'billingTypes',
      label: 'Billing Types',
      singular: 'Billing Type',
      icon: 'bi-receipt',
      description: 'Manage billing categories.'
    },
    {
      key: 'checkInTypes',
      label: 'Check-in Types',
      singular: 'Check-in Type',
      icon: 'bi-clipboard-check',
      description: 'Manage patient check-in types.'
    },
    {
      key: 'consultants',
      label: 'Consultants',
      singular: 'Consultant',
      icon: 'bi-person-badge',
      description: 'Manage available consultants.'
    },
    {
      key: 'clinics',
      label: 'Clinics',
      singular: 'Clinic',
      icon: 'bi-hospital',
      description: 'Manage hospital clinics.'
    }
  ];

  settings: Record<string, SettingRecord[]> = {};

  pharmacySettings = {
    pharmacyName: 'MEDICS Pharmacy',
    facilityName: '',
    registrationNumber: '',
    address: '',
    phone: '',
    email: '',
    currency: 'TZS',
    taxRate: 0,
    lowStockThreshold: 10,
    allowNegativeStock: false,
    requirePrescription: true
  };

  auditLogs: AuditLog[] = [];

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.loadSettings();
    this.loadPharmacySettings();
  }

  // =====================================================
  // DASHBOARD GETTERS
  // =====================================================

  get totalModules(): number {
    return this.adminModules.length;
  }

  get userCount(): number {
    return 8;
  }

  get roleCount(): number {
    return 4;
  }

  get pendingTasks(): number {
    return 2;
  }

  // =====================================================
  // SYSTEM SETTINGS GETTERS
  // =====================================================

  get currentCategory(): SettingCategory {
    return this.categories.find(
      category => category.key === this.selectedCategory
    ) ?? this.categories[0];
  }

  get currentRecords(): SettingRecord[] {
    return this.settings[this.selectedCategory] ?? [];
  }

  get filteredRecords(): SettingRecord[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.currentRecords;
    }

    return this.currentRecords.filter(record =>
      record.name.toLowerCase().includes(term) ||
      record.description.toLowerCase().includes(term)
    );
  }

  get totalRecords(): number {
    return Object.values(this.settings)
      .reduce((total, records) => total + records.length, 0);
  }

  get activeCount(): number {
    return Object.values(this.settings)
      .reduce(
        (total, records) =>
          total + records.filter(record => record.active).length,
        0
      );
  }

  get inactiveCount(): number {
    return this.totalRecords - this.activeCount;
  }

  get categoryCount(): number {
    return this.categories.length;
  }

  get isEditing(): boolean {
    return this.editingId !== null;
  }

  // =====================================================
  // AUDIT LOG GETTERS
  // =====================================================

  get filteredAuditLogs(): AuditLog[] {
    const term = this.auditSearchTerm.trim().toLowerCase();

    if (!term) {
      return this.auditLogs;
    }

    return this.auditLogs.filter(log =>
      log.action.toLowerCase().includes(term) ||
      log.module.toLowerCase().includes(term) ||
      log.description.toLowerCase().includes(term) ||
      log.performedBy.toLowerCase().includes(term)
    );
  }

  get totalAuditLogs(): number {
    return this.auditTotalCount;
  }

  get todayAuditLogs(): number {
    const today = new Date().toDateString();

    return this.auditLogs.filter(log =>
      this.isValidDate(log.date) &&
      new Date(log.date).toDateString() === today
    ).length;
  }

  get createAuditLogs(): number {
    return this.auditLogs.filter(log => log.type === 'create').length;
  }

  get updateAuditLogs(): number {
    return this.auditLogs.filter(log => log.type === 'update').length;
  }

  // =====================================================
  // NAVIGATION
  // =====================================================

  openModule(
    module: 'dashboard' | 'system' | 'pharmacy' | 'audit'
  ): void {
    this.activeModule = module;
    this.successMessage = '';
    this.formError = '';
    this.showForm = false;
    this.searchTerm = '';
    this.auditSearchTerm = '';

    if (module === 'system') {
      this.settingsMenuOpen = true;
    }

    if (module === 'audit') {
      this.loadAuditLogs();
    }
  }

  backToAdministration(): void {
    this.openModule('dashboard');
  }

  toggleSettingsMenu(): void {
    this.settingsMenuOpen = !this.settingsMenuOpen;
  }

  selectCategory(key: string): void {
    const exists = this.categories.some(
      category => category.key === key
    );

    if (!exists) {
      return;
    }

    this.selectedCategory = key;
    this.activeModule = 'system';
    this.settingsMenuOpen = true;
    this.searchTerm = '';
    this.showForm = false;
    this.successMessage = '';
    this.formError = '';
  }

  quickAction(action: string): void {
    switch (action) {
      case 'user':
        this.router.navigate(['/users']);
        break;

      case 'roles':
        this.router.navigate(['/administration/roles']);
        break;

      case 'settings':
        this.openModule('system');
        this.selectCategory('transactionTypes');
        break;

      case 'pharmacy':
        this.openModule('pharmacy');
        break;

      case 'audit':
        this.openModule('audit');
        break;

      default:
        console.warn('Unknown administration action:', action);
    }
  }

  // =====================================================
  // SYSTEM SETTINGS CRUD
  // =====================================================

  openAddForm(): void {
    this.editingId = null;
    this.formName = '';
    this.formDescription = '';
    this.formError = '';
    this.showForm = true;
  }

  openEditForm(record: SettingRecord): void {
    this.editingId = record.id;
    this.formName = record.name;
    this.formDescription = record.description;
    this.formError = '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
    this.formName = '';
    this.formDescription = '';
    this.formError = '';
  }

  saveRecord(): void {
    const name = this.formName.trim();
    const description = this.formDescription.trim();

    if (!name) {
      this.formError = 'Please enter a name.';
      return;
    }

    const duplicate = this.currentRecords.some(record =>
      record.name.toLowerCase() === name.toLowerCase() &&
      record.id !== this.editingId
    );

    if (duplicate) {
      this.formError = 'This record already exists.';
      return;
    }

    if (this.isEditing) {
      const index = this.currentRecords.findIndex(
        record => record.id === this.editingId
      );

      if (index === -1) {
        this.formError = 'Record could not be found.';
        return;
      }

      this.settings[this.selectedCategory][index] = {
        ...this.settings[this.selectedCategory][index],
        name,
        description
      };

      if (!this.persistSettings()) {
        this.formError = 'Unable to save data in this browser.';
        return;
      }

      this.successMessage = 'Record updated successfully.';

    } else {
      const newRecord: SettingRecord = {
        id: this.generateId(),
        name,
        description,
        active: true,
        createdAt: new Date().toISOString()
      };

      this.settings[this.selectedCategory] = [
        ...this.currentRecords,
        newRecord
      ];

      if (!this.persistSettings()) {
        this.settings[this.selectedCategory] =
          this.currentRecords.filter(
            record => record.id !== newRecord.id
          );

        this.formError = 'Unable to save data in this browser.';
        return;
      }

      this.successMessage = 'Record added successfully.';
    }

    this.closeForm();
  }

  toggleStatus(record: SettingRecord): void {
    const previousStatus = record.active;
    record.active = !record.active;

    if (!this.persistSettings()) {
      record.active = previousStatus;
      return;
    }

    this.successMessage = record.active
      ? 'Record activated successfully.'
      : 'Record deactivated successfully.';
  }

  deleteRecord(record: SettingRecord): void {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${record.name}"?`
    );

    if (!confirmed) {
      return;
    }

    const previousRecords = [...this.currentRecords];

    this.settings[this.selectedCategory] =
      this.currentRecords.filter(
        item => item.id !== record.id
      );

    if (!this.persistSettings()) {
      this.settings[this.selectedCategory] = previousRecords;
      return;
    }

    this.successMessage = 'Record deleted successfully.';
  }

  trackByRecord(
    index: number,
    record: SettingRecord
  ): number {
    return record.id;
  }

  // =====================================================
  // PHARMACY SETTINGS
  // =====================================================

  savePharmacySettings(): void {
    if (!this.pharmacySettings.pharmacyName.trim()) {
      this.formError = 'Pharmacy name is required.';
      return;
    }

    if (
      this.pharmacySettings.taxRate < 0 ||
      this.pharmacySettings.taxRate > 100
    ) {
      this.formError = 'Tax rate must be between 0 and 100.';
      return;
    }

    if (this.pharmacySettings.lowStockThreshold < 0) {
      this.formError = 'Low stock threshold cannot be negative.';
      return;
    }

    try {
      localStorage.setItem(
        this.pharmacyStorageKey,
        JSON.stringify(this.pharmacySettings)
      );

      this.formError = '';
      this.successMessage = 'Pharmacy settings saved successfully.';

    } catch (error) {
      console.error('Unable to save pharmacy settings:', error);
      this.formError = 'Unable to save pharmacy settings.';
    }
  }

  private loadPharmacySettings(): void {
    try {
      const stored = localStorage.getItem(
        this.pharmacyStorageKey
      );

      if (stored) {
        const parsed = JSON.parse(stored);

        this.pharmacySettings = {
          ...this.pharmacySettings,
          ...parsed
        };
      }
    } catch (error) {
      console.error('Unable to load pharmacy settings:', error);
    }
  }

  // =====================================================
  // AUDIT LOGS - DJANGO API
  // =====================================================

  private loadAuditLogs(): void {
    const requestId = ++this.auditRequestId;

    this.auditLoading = true;
    this.auditError = '';

    this.apiService.get<AuditApiResponse | any[]>('audit/')
      .subscribe({
        next: response => {
          // Ignore an older response if another request was made.
          if (requestId !== this.auditRequestId) {
            return;
          }

          const records = Array.isArray(response)
            ? response
            : response?.results ?? [];

          this.auditTotalCount = Array.isArray(response)
            ? records.length
            : response?.count ?? records.length;

          this.auditLogs = records.map(
            (item: any): AuditLog => this.mapAuditLog(item)
          );

          this.auditLoading = false;
        },

        error: error => {
          if (requestId !== this.auditRequestId) {
            return;
          }

          console.error('Unable to load audit logs:', error);

          this.auditLogs = [];
          this.auditTotalCount = 0;
          this.auditLoading = false;

          if (error.status === 401) {
            this.auditError =
              'Authentication failed. Please login again.';
          } else if (error.status === 403) {
            this.auditError =
              'You do not have permission to view audit logs.';
          } else {
            this.auditError =
              'Unable to load audit logs from the server.';
          }
        }
      });
  }

  private mapAuditLog(item: any): AuditLog {
    const rawAction = String(
      item.action_display ??
      item.action ??
      item.action_type ??
      'Activity'
    );

    const action = rawAction.trim();
    const normalizedAction = action.toLowerCase();

    let type: AuditLog['type'] = 'settings';

    if (
      normalizedAction.includes('create') ||
      normalizedAction.includes('add')
    ) {
      type = 'create';
    } else if (
      normalizedAction.includes('update') ||
      normalizedAction.includes('edit')
    ) {
      type = 'update';
    } else if (
      normalizedAction.includes('delete') ||
      normalizedAction.includes('remove')
    ) {
      type = 'delete';
    } else if (
      normalizedAction.includes('status') ||
      normalizedAction.includes('activate') ||
      normalizedAction.includes('deactivate')
    ) {
      type = 'status';
    }

    return {
      id: Number(item.id),
      action: action,
      module: String(
        item.module ??
        item.app_label ??
        item.content_type?.app_label ??
        'System'
      ),
      description: String(
        item.description ??
        item.object_repr ??
        item.object ??
        ''
      ),
      performedBy: String(
        item.username ??
        item.performed_by ??
        item.user?.username ??
        'Unknown User'
      ),
      date: String(
        item.created_at ??
        item.timestamp ??
        item.date ??
        ''
      ),
      type
    };
  }

  private isValidDate(value: string): boolean {
    return !!value && !Number.isNaN(new Date(value).getTime());
  }

  clearAuditLogs(): void {
    // Audit logs are permanent accountability records.
    // This action only clears the current search filter.
    this.auditSearchTerm = '';
    this.successMessage = '';
    this.auditError =
      'Audit logs are retained for system accountability.';
  }

  // =====================================================
  // STORAGE
  // =====================================================

  private generateId(): number {
    return Date.now() + Math.floor(Math.random() * 1000);
  }

  private loadSettings(): void {
    const defaults = this.getDefaultSettings();

    try {
      const stored = localStorage.getItem(this.storageKey);

      if (!stored) {
        this.settings = defaults;
        this.persistSettings();
        return;
      }

      const parsed = JSON.parse(stored);

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        this.settings = defaults;
        this.persistSettings();
        return;
      }

      const loaded: Record<string, SettingRecord[]> = {};

      for (const category of this.categories) {
        const records = parsed[category.key];

        loaded[category.key] = Array.isArray(records)
          ? records.filter((record: any) =>
              record &&
              typeof record.id === 'number' &&
              typeof record.name === 'string'
            )
          : defaults[category.key];
      }

      this.settings = loaded;

    } catch (error) {
      console.error('Unable to load system settings:', error);
      this.settings = defaults;
    }
  }

  private persistSettings(): boolean {
    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify(this.settings)
      );

      return true;

    } catch (error) {
      console.error('Unable to save system settings:', error);
      return false;
    }
  }

  private getDefaultSettings(): Record<string, SettingRecord[]> {
    const createRecords = (names: string[]): SettingRecord[] =>
      names.map((name, index) => ({
        id: Date.now() + index + Math.floor(Math.random() * 10000),
        name,
        description: '',
        active: true,
        createdAt: new Date().toISOString()
      }));

    return {
      transactionTypes: createRecords(['Cash', 'Credit']),
      sponsors: createRecords(['CASH', 'NHIF', 'PRIVATE', 'OTHER']),
      medicineCategories: createRecords([
        'Tablet',
        'Capsule',
        'Sachet',
        'Eye Drops'
      ]),
      dispensingLocations: createRecords([
        'GENERAL DISPENSING',
        'EYE PHARMACY'
      ]),
      subDepartments: createRecords([
        'GENERAL DISPENSING',
        'OUTPATIENT'
      ]),
      billingTypes: createRecords([
        'Outpatient Cash',
        'Outpatient Credit',
        'Insurance'
      ]),
      checkInTypes: createRecords([
        'Pharmacy',
        'Outpatient',
        'Emergency'
      ]),
      consultants: createRecords([
        'Dr. John',
        'Dr. Mary'
      ]),
      clinics: createRecords([
        'General Clinic',
        'Eye Clinic'
      ])
    };
  }
}
