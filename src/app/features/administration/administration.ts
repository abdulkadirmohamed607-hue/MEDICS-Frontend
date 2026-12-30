
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Observable } from 'rxjs';
import {
  expand,
  finalize,
  reduce
} from 'rxjs/operators';

import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { ApiService } from '../../core/services/api.service';

// =====================================================
// INTERFACES
// =====================================================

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

interface ApiSystemSetting {
  id: number;
  category: string;
  category_label?: string;
  name: string;
  description: string;
  is_active?: boolean;
  active?: boolean;
  created_at?: string;
  createdAt?: string;
}

interface PaginatedSettingsResponse {
  count?: number;
  next: string | null;
  previous: string | null;
  results: ApiSystemSetting[];
}

interface PharmacySettingsApi {
  id?: number;
  pharmacy_name?: string;
  facility_name?: string;
  registration_number?: string;
  address?: string;
  phone?: string;
  email?: string;
  currency?: string;
  tax_rate?: number;
  low_stock_threshold?: number;
  allow_negative_stock?: boolean;
  require_prescription?: boolean;
  updated_at?: string;
}

interface PharmacySettingsPayload {
  pharmacy_name: string;
  facility_name: string;
  registration_number: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  tax_rate: number;
  low_stock_threshold: number;
  allow_negative_stock: boolean;
  require_prescription: boolean;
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

// =====================================================
// COMPONENT
// =====================================================

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TopbarComponent
  ],
  templateUrl: './administration.html',
  styleUrl: './administration.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Administration implements OnInit {

  username = 'Administrator';

  activeModule: 'dashboard' | 'system' | 'pharmacy' | 'audit' =
    'dashboard';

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

  settingsLoading = false;
  savingRecord = false;
  pharmacyLoading = false;
  pharmacySaving = false;

  // =====================================================
  // CHANGE DETECTION
  // =====================================================

  constructor(
    private readonly router: Router,
    private readonly apiService: ApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  private refreshView(): void {
    this.cdr.markForCheck();
  }

  // =====================================================
  // LAZY LOADING CACHE
  // =====================================================

  private loadedCategories = new Set<string>();
  private loadingCategories = new Set<string>();

  private pharmacySettingsLoaded = false;

  // =====================================================
  // API ENDPOINTS
  // =====================================================

  private readonly settingsEndpoint = 'administration/settings/';
  private readonly pharmacyEndpoint = 'administration/pharmacy/';
  private readonly auditEndpoint = 'audit/';

  // =====================================================
  // AUDIT STATE
  // =====================================================

  auditLoading = false;
  auditError = '';

  private auditTotalCount = 0;
  private auditRequestId = 0;
  private auditLoaded = false;

  private todayAuditCount = 0;
  private createAuditCount = 0;
  private updateAuditCount = 0;

  // =====================================================
  // ADMIN MODULES
  // =====================================================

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

  // =====================================================
  // SYSTEM SETTING CATEGORIES
  // =====================================================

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
      key: 'units',
      label: 'Medicine Units',
      singular: 'Medicine Unit',
      icon: 'bi-rulers',
      description: 'Manage medicine measurement and dispensing units.'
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
    },
    {
      key: 'reorderLevel',
      label: 'Reorder Level',
      singular: 'Reorder Level',
      icon: 'bi-box-seam',
      description:
        'Configure the minimum stock quantity used to identify low-stock medicines.'
    }
  ];

  settings: Record<string, SettingRecord[]> = {};

  // =====================================================
  // PHARMACY SETTINGS
  // =====================================================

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

  // =====================================================
  // INITIALIZATION
  // =====================================================

  ngOnInit(): void {
    this.initializeSettings();
  }

  private initializeSettings(): void {
    for (const category of this.categories) {
      this.settings[category.key] = [];
    }

    this.refreshView();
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
    return Object.values(this.settings).reduce(
      (total, records) => total + records.length,
      0
    );
  }

  get activeCount(): number {
    return Object.values(this.settings).reduce(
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
    return this.todayAuditCount;
  }

  get createAuditLogs(): number {
    return this.createAuditCount;
  }

  get updateAuditLogs(): number {
    return this.updateAuditCount;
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
    this.auditError = '';

    this.showForm = false;
    this.searchTerm = '';
    this.auditSearchTerm = '';

    if (module === 'system') {
      this.settingsMenuOpen = true;

      if (!this.loadedCategories.has(this.selectedCategory)) {
        this.loadSettings(this.selectedCategory);
      }
    }

    if (module === 'pharmacy') {
      if (
        !this.pharmacySettingsLoaded &&
        !this.pharmacyLoading
      ) {
        this.loadPharmacySettings();
      }
    }

    if (module === 'audit') {
      if (!this.auditLoaded && !this.auditLoading) {
        this.loadAuditLogs(false);
      }
    }

    this.refreshView();
  }

  backToAdministration(): void {
    this.openModule('dashboard');
  }

  toggleSettingsMenu(): void {
    this.settingsMenuOpen = !this.settingsMenuOpen;
    this.refreshView();
  }

  // =====================================================
  // SELECT CATEGORY
  // =====================================================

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

    if (!this.loadedCategories.has(key)) {
      this.loadSettings(key);
    }

    this.refreshView();
  }

  // =====================================================
  // QUICK ACTIONS
  // =====================================================

  quickAction(action: string): void {

    switch (action) {

      case 'user':
        void this.router.navigate(['/users']);
        break;

      case 'roles':
        void this.router.navigate(['/administration/roles']);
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
  // LOAD ONE SYSTEM SETTINGS CATEGORY
  // =====================================================

  private loadSettings(
    category: string = this.selectedCategory
  ): void {

    if (
      this.loadedCategories.has(category) ||
      this.loadingCategories.has(category)
    ) {
      return;
    }

    this.loadingCategories.add(category);
    this.settingsLoading = true;
    this.formError = '';

    this.refreshView();

    this.loadCategoryRecords(category)
      .pipe(
        finalize(() => {
          this.loadingCategories.delete(category);

          this.settingsLoading =
            this.loadingCategories.size > 0;

          this.refreshView();
        })
      )
      .subscribe({

        next: records => {

          this.settings = {
            ...this.settings,
            [category]: records
          };

          this.loadedCategories.add(category);
          this.refreshView();
        },

        error: error => {

          console.error(`Unable to load ${category}:`, error);

          this.formError = this.getApiErrorMessage(
            error,
            `Unable to load ${category} from server.`
          );

          this.refreshView();
        }
      });
  }

  // =====================================================
  // LOAD CATEGORY RECORDS WITH PAGINATION
  // =====================================================

  private loadCategoryRecords(
    category: string
  ): Observable<SettingRecord[]> {

    const encodedCategory = encodeURIComponent(category);

    const firstEndpoint =
      `${this.settingsEndpoint}?category=${encodedCategory}`;

    return this.apiService
      .get<PaginatedSettingsResponse>(firstEndpoint)
      .pipe(

        expand(response => {

          if (!response?.next) {
            return EMPTY;
          }

          let nextPage: string | null = null;

          try {
            const nextUrl = new URL(
              response.next,
              'http://localhost'
            );

            nextPage = nextUrl.searchParams.get('page');

          } catch {
            return EMPTY;
          }

          if (!nextPage) {
            return EMPTY;
          }

          const nextEndpoint =
            `${this.settingsEndpoint}?category=${encodedCategory}&page=${encodeURIComponent(nextPage)}`;

          return this.apiService.get<PaginatedSettingsResponse>(
            nextEndpoint
          );
        }),

        reduce(
          (
            allRecords: SettingRecord[],
            response: PaginatedSettingsResponse
          ) => {

            const records = (response?.results ?? []).map(
              item => this.mapSettingRecord(item)
            );

            return [...allRecords, ...records];
          },
          [] as SettingRecord[]
        )
      );
  }

  // =====================================================
  // MAP SYSTEM SETTING
  // =====================================================

  private mapSettingRecord(
    item: ApiSystemSetting
  ): SettingRecord {

    return {
      id: Number(item.id),
      name: String(item.name ?? ''),
      description: String(item.description ?? ''),
      active: Boolean(item.is_active ?? item.active ?? false),
      createdAt: String(
        item.created_at ??
        item.createdAt ??
        ''
      )
    };
  }

  // =====================================================
  // SYSTEM SETTINGS CRUD
  // =====================================================

  openAddForm(): void {

    // Reorder Level permits only one configuration.
    // If it already exists, open it for editing.
    if (this.selectedCategory === 'reorderLevel') {

      const existingRecord = this.currentRecords[0];

      if (existingRecord) {
        this.openEditForm(existingRecord);
        return;
      }
    }

    this.editingId = null;
    this.formName = '';
    this.formDescription = '';

    this.formError = '';
    this.successMessage = '';
    this.showForm = true;

    this.refreshView();
  }

  openEditForm(record: SettingRecord): void {

    this.editingId = record.id;
    this.formName = record.name;
    this.formDescription = record.description;

    this.formError = '';
    this.successMessage = '';
    this.showForm = true;

    this.refreshView();
  }

  closeForm(): void {

    this.showForm = false;
    this.editingId = null;
    this.formName = '';
    this.formDescription = '';
    this.formError = '';

    this.refreshView();
  }

  // =====================================================
  // VALIDATE REORDER LEVEL
  // =====================================================

  private validateReorderLevel(name: string): boolean {

    const value = Number(name);

    if (
      name.trim() === '' ||
      !Number.isFinite(value) ||
      value < 0 ||
      !Number.isInteger(value)
    ) {
      this.formError =
        'Reorder Level must be a whole number equal to or greater than zero.';

      return false;
    }

    const existingRecord = this.currentRecords.find(
      record => record.id !== this.editingId
    );

    if (existingRecord) {
      this.formError =
        'Only one Reorder Level configuration is allowed. Please edit the existing record.';

      return false;
    }

    return true;
  }

  // =====================================================
  // SAVE SYSTEM SETTING
  // =====================================================

  saveRecord(): void {

    const name = this.formName.trim();
    const description = this.formDescription.trim();

    if (!name) {
      this.formError = 'Please enter a name.';
      this.refreshView();
      return;
    }

    // Reorder Level validation
    if (this.selectedCategory === 'reorderLevel') {

      if (!this.validateReorderLevel(name)) {
        this.refreshView();
        return;
      }
    }

    const duplicate = this.currentRecords.some(record =>
      record.name.toLowerCase() === name.toLowerCase() &&
      record.id !== this.editingId
    );

    if (duplicate) {
      this.formError = 'This record already exists.';
      this.refreshView();
      return;
    }

    if (this.savingRecord) {
      return;
    }

    this.formError = '';
    this.successMessage = '';
    this.savingRecord = true;

    const category = this.selectedCategory;

    const payload = {
      category,
      name,
      description
    };

    // UPDATE EXISTING RECORD
    if (this.isEditing && this.editingId !== null) {

      const id = this.editingId;

      this.apiService.patch<ApiSystemSetting>(
        `${this.settingsEndpoint}${id}/`,
        payload
      )
        .pipe(
          finalize(() => {
            this.savingRecord = false;
            this.refreshView();
          })
        )
        .subscribe({

          next: response => {

            const updatedRecord =
              this.mapSettingRecord(response);

            this.settings[category] =
              (this.settings[category] ?? []).map(record =>
                record.id === id ? updatedRecord : record
              );

            this.successMessage =
              category === 'reorderLevel'
                ? 'Reorder Level updated successfully.'
                : 'Record updated successfully.';

            this.closeForm();
            this.refreshView();
          },

          error: error => {

            console.error(
              'Unable to update setting:',
              error
            );

            this.formError = this.getApiErrorMessage(
              error,
              'Unable to update record.'
            );

            this.refreshView();
          }
        });

      return;
    }

    // CREATE NEW RECORD
    this.apiService.post<ApiSystemSetting>(
      this.settingsEndpoint,
      payload
    )
      .pipe(
        finalize(() => {
          this.savingRecord = false;
          this.refreshView();
        })
      )
      .subscribe({

        next: response => {

          const newRecord =
            this.mapSettingRecord(response);

          this.settings[category] = [
            ...(this.settings[category] ?? []),
            newRecord
          ];

          this.loadedCategories.add(category);

          this.successMessage =
            category === 'reorderLevel'
              ? 'Reorder Level saved successfully.'
              : 'Record added successfully.';

          this.closeForm();
          this.refreshView();
        },

        error: error => {

          console.error(
            'Unable to create setting:',
            error
          );

          this.formError = this.getApiErrorMessage(
            error,
            'Unable to add record.'
          );

          this.refreshView();
        }
      });
  }

  // =====================================================
  // ACTIVATE / DEACTIVATE SETTING
  // =====================================================

  toggleStatus(record: SettingRecord): void {

    const newStatus = !record.active;

    this.successMessage = '';
    this.formError = '';

    this.apiService.patch<ApiSystemSetting>(
      `${this.settingsEndpoint}${record.id}/`,
      { is_active: newStatus }
    )
      .pipe(
        finalize(() => this.refreshView())
      )
      .subscribe({

        next: response => {

          const updatedRecord =
            this.mapSettingRecord(response);

          this.settings[this.selectedCategory] =
            this.currentRecords.map(item =>
              item.id === record.id ? updatedRecord : item
            );

          this.successMessage = newStatus
            ? 'Record activated successfully.'
            : 'Record deactivated successfully.';

          this.refreshView();
        },

        error: error => {

          console.error(
            'Unable to change setting status:',
            error
          );

          this.formError = this.getApiErrorMessage(
            error,
            'Unable to change record status.'
          );

          this.refreshView();
        }
      });
  }

  // =====================================================
  // DELETE SETTING
  // =====================================================

  deleteRecord(record: SettingRecord): void {

    const confirmed = window.confirm(
      `Are you sure you want to delete "${record.name}"?`
    );

    if (!confirmed) {
      return;
    }

    this.apiService.delete<void>(
      `${this.settingsEndpoint}${record.id}/`
    )
      .pipe(
        finalize(() => this.refreshView())
      )
      .subscribe({

        next: () => {

          this.settings[this.selectedCategory] =
            this.currentRecords.filter(
              item => item.id !== record.id
            );

          this.successMessage = 'Record deleted successfully.';
          this.formError = '';

          this.refreshView();
        },

        error: error => {

          console.error(
            'Unable to delete setting:',
            error
          );

          this.formError = this.getApiErrorMessage(
            error,
            'Unable to delete record.'
          );

          this.refreshView();
        }
      });
  }

  trackByRecord(
    index: number,
    record: SettingRecord
  ): number {
    return record.id;
  }

  // =====================================================
  // PHARMACY SETTINGS - MAP RESPONSE
  // =====================================================

  private mapPharmacySettings(
    response: PharmacySettingsApi
  ): void {

    this.pharmacySettings = {

      pharmacyName:
        response.pharmacy_name ?? 'MEDICS Pharmacy',

      facilityName:
        response.facility_name ?? '',

      registrationNumber:
        response.registration_number ?? '',

      address:
        response.address ?? '',

      phone:
        response.phone ?? '',

      email:
        response.email ?? '',

      currency:
        response.currency ?? 'TZS',

      taxRate:
        Number(response.tax_rate ?? 0),

      lowStockThreshold:
        Number(response.low_stock_threshold ?? 10),

      allowNegativeStock:
        Boolean(response.allow_negative_stock),

      requirePrescription:
        response.require_prescription ?? true
    };
  }

  // =====================================================
  // PHARMACY SETTINGS - LOAD
  // =====================================================

  private loadPharmacySettings(): void {

    if (
      this.pharmacyLoading ||
      this.pharmacySettingsLoaded
    ) {
      return;
    }

    this.pharmacyLoading = true;
    this.formError = '';

    this.refreshView();

    this.apiService.get<PharmacySettingsApi>(
      this.pharmacyEndpoint
    )
      .pipe(
        finalize(() => {
          this.pharmacyLoading = false;
          this.refreshView();
        })
      )
      .subscribe({

        next: response => {

          this.mapPharmacySettings(response);
          this.pharmacySettingsLoaded = true;

          this.refreshView();
        },

        error: error => {

          console.error(
            'Unable to load pharmacy settings:',
            error
          );

          this.pharmacySettingsLoaded = false;

          this.formError = this.getApiErrorMessage(
            error,
            'Unable to load pharmacy settings.'
          );

          this.refreshView();
        }
      });
  }

  // =====================================================
  // PHARMACY SETTINGS - SAVE
  // =====================================================

  savePharmacySettings(): void {

    if (this.pharmacySaving || this.pharmacyLoading) {
      return;
    }

    const pharmacyName =
      this.pharmacySettings.pharmacyName.trim();

    if (!pharmacyName) {
      this.formError = 'Pharmacy name is required.';
      this.refreshView();
      return;
    }

    const taxRate = Number(this.pharmacySettings.taxRate);

    const lowStockThreshold =
      Number(this.pharmacySettings.lowStockThreshold);

    if (
      !Number.isFinite(taxRate) ||
      taxRate < 0 ||
      taxRate > 100
    ) {
      this.formError =
        'Tax rate must be between 0 and 100.';

      this.refreshView();
      return;
    }

    if (
      !Number.isFinite(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      this.formError =
        'Low stock threshold cannot be negative.';

      this.refreshView();
      return;
    }

    const payload: PharmacySettingsPayload = {

      pharmacy_name: pharmacyName,

      facility_name:
        this.pharmacySettings.facilityName.trim(),

      registration_number:
        this.pharmacySettings.registrationNumber.trim(),

      address:
        this.pharmacySettings.address.trim(),

      phone:
        this.pharmacySettings.phone.trim(),

      email:
        this.pharmacySettings.email.trim(),

      currency:
        this.pharmacySettings.currency.trim(),

      tax_rate: taxRate,

      low_stock_threshold: lowStockThreshold,

      allow_negative_stock:
        this.pharmacySettings.allowNegativeStock,

      require_prescription:
        this.pharmacySettings.requirePrescription
    };

    this.pharmacySaving = true;
    this.formError = '';
    this.successMessage = '';

    this.apiService.put<PharmacySettingsApi>(
      this.pharmacyEndpoint,
      payload
    )
      .pipe(
        finalize(() => {
          this.pharmacySaving = false;
          this.refreshView();
        })
      )
      .subscribe({

        next: response => {

          if (
            response &&
            response.pharmacy_name !== undefined
          ) {

            this.mapPharmacySettings(response);

          } else {

            this.pharmacySettings = {
              pharmacyName: payload.pharmacy_name,
              facilityName: payload.facility_name,
              registrationNumber: payload.registration_number,
              address: payload.address,
              phone: payload.phone,
              email: payload.email,
              currency: payload.currency,
              taxRate: payload.tax_rate,
              lowStockThreshold: payload.low_stock_threshold,
              allowNegativeStock: payload.allow_negative_stock,
              requirePrescription: payload.require_prescription
            };
          }

          this.pharmacySettingsLoaded = true;

          this.successMessage =
            'Pharmacy settings saved successfully.';

          this.refreshView();
        },

        error: error => {

          console.error(
            'Unable to save pharmacy settings:',
            error
          );

          this.formError = this.getApiErrorMessage(
            error,
            'Unable to save pharmacy settings.'
          );

          this.refreshView();
        }
      });
  }

  // =====================================================
  // AUDIT LOGS - LOAD FROM DJANGO
  // =====================================================

  loadAuditLogs(force = true): void {

    if (this.auditLoading) {
      return;
    }

    if (this.auditLoaded && !force) {
      return;
    }

    const requestId = ++this.auditRequestId;

    this.auditLoading = true;
    this.auditError = '';

    this.refreshView();

    this.apiService.get<AuditApiResponse | any[]>(
      this.auditEndpoint
    )
      .pipe(
        finalize(() => {
          if (requestId === this.auditRequestId) {
            this.auditLoading = false;
            this.refreshView();
          }
        })
      )
      .subscribe({

        next: response => {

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
            (item: any): AuditLog =>
              this.mapAuditLog(item)
          );

          const today = new Date().toDateString();

          this.todayAuditCount = 0;
          this.createAuditCount = 0;
          this.updateAuditCount = 0;

          for (const log of this.auditLogs) {

            if (
              this.isValidDate(log.date) &&
              new Date(log.date).toDateString() === today
            ) {
              this.todayAuditCount++;
            }

            if (log.type === 'create') {
              this.createAuditCount++;
            }

            if (log.type === 'update') {
              this.updateAuditCount++;
            }
          }

          this.auditLoaded = true;
          this.refreshView();
        },

        error: error => {

          if (requestId !== this.auditRequestId) {
            return;
          }

          console.error(
            'Unable to load audit logs:',
            error
          );

          this.auditLoaded = false;

          if (error.status === 401) {
            this.auditError =
              'Authentication failed. Please login again.';
          } else if (error.status === 403) {
            this.auditError =
              'You do not have permission to view audit logs.';
          } else if (error.status === 404) {
            this.auditError =
              'Audit logs API endpoint was not found.';
          } else {
            this.auditError =
              'Unable to load audit logs from the server.';
          }

          this.refreshView();
        }
      });
  }

  // =====================================================
  // MAP AUDIT LOG
  // =====================================================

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

      action,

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

  // =====================================================
  // DATE VALIDATION
  // =====================================================

  private isValidDate(value: string): boolean {

    return !!value &&
      !Number.isNaN(new Date(value).getTime());
  }

  // =====================================================
  // REFRESH AUDIT LOGS
  // =====================================================

  clearAuditLogs(): void {

    this.auditSearchTerm = '';
    this.successMessage = '';
    this.auditError = '';

    this.loadAuditLogs(true);
    this.refreshView();
  }

  // =====================================================
  // API ERROR HANDLING
  // =====================================================

  private getApiErrorMessage(
    error: any,
    fallback: string
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the server. Check your connection.';
    }

    if (error?.status === 401) {
      return 'Authentication failed. Please login again.';
    }

    if (error?.status === 403) {
      return 'You do not have permission to perform this action.';
    }

    if (error?.status === 404) {
      return 'The requested resource was not found.';
    }

    if (error?.status === 400 && error?.error) {

      const details = error.error;

      if (typeof details === 'string') {
        return details;
      }

      if (details.detail) {
        return String(details.detail);
      }

      if (details.message) {
        return String(details.message);
      }

      const firstKey = Object.keys(details)[0];

      if (firstKey) {

        const value = details[firstKey];

        if (Array.isArray(value)) {
          return `${firstKey}: ${String(value[0])}`;
        }

        return `${firstKey}: ${String(value)}`;
      }
    }

    if (error?.error?.detail) {
      return String(error.error.detail);
    }

    if (error?.error?.message) {
      return String(error.error.message);
    }

    return fallback;
  }
}
