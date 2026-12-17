
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';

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

@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './system-settings.html',
  styleUrl: './system-settings.css'
})
export class SystemSettings implements OnInit {

  private readonly storageKey = 'medics_system_settings_v1';

  categories: SettingCategory[] = [
    {
      key: 'transactionTypes',
      label: 'Transaction Types',
      singular: 'Transaction Type',
      icon: 'bi-arrow-left-right',
      description: 'Manage payment and transaction methods.'
    },
    {
      key: 'sponsors',
      label: 'Sponsors',
      singular: 'Sponsor',
      icon: 'bi-people',
      description: 'Manage insurance companies and payment sponsors.'
    },
    {
      key: 'medicineCategories',
      label: 'Medicine Categories',
      singular: 'Medicine Category',
      icon: 'bi-capsule',
      description: 'Classify medicines and pharmacy products.'
    },
    {
      key: 'dispensingLocations',
      label: 'Dispensing Locations',
      singular: 'Dispensing Location',
      icon: 'bi-geo-alt',
      description: 'Manage pharmacy dispensing points.'
    },
    {
      key: 'subDepartments',
      label: 'Sub Departments',
      singular: 'Sub Department',
      icon: 'bi-diagram-3',
      description: 'Manage pharmacy and service sub departments.'
    },
    {
      key: 'billingTypes',
      label: 'Billing Types',
      singular: 'Billing Type',
      icon: 'bi-receipt',
      description: 'Configure customer and patient billing types.'
    },
    {
      key: 'checkInTypes',
      label: 'Check-in Types',
      singular: 'Check-in Type',
      icon: 'bi-clipboard-check',
      description: 'Manage patient check-in categories.'
    },
    {
      key: 'consultants',
      label: 'Consultants',
      singular: 'Consultant',
      icon: 'bi-person-badge',
      description: 'Manage doctors and consultants.'
    },
    {
      key: 'clinics',
      label: 'Clinics',
      singular: 'Clinic',
      icon: 'bi-hospital',
      description: 'Manage clinics and service points.'
    }
  ];

  settings: Record<string, SettingRecord[]> = {};

  selectedCategory = 'transactionTypes';
  searchTerm = '';

  showForm = false;
  editingId: number | null = null;

  formName = '';
  formDescription = '';

  formError = '';
  successMessage = '';

  constructor() {}

  ngOnInit(): void {
    this.loadSettings();
  }

  // ==========================================
  // CATEGORY GETTERS
  // ==========================================

  get currentCategory(): SettingCategory {
    return (
      this.categories.find(
        category => category.key === this.selectedCategory
      ) ?? this.categories[0]
    );
  }

  get currentRecords(): SettingRecord[] {
    return this.settings[this.selectedCategory] ?? [];
  }

  get filteredRecords(): SettingRecord[] {
    const search = this.searchTerm.trim().toLowerCase();

    if (!search) {
      return this.currentRecords;
    }

    return this.currentRecords.filter(record =>
      record.name.toLowerCase().includes(search) ||
      record.description.toLowerCase().includes(search)
    );
  }

  get activeCount(): number {
    return this.currentRecords.filter(
      record => record.active
    ).length;
  }

  get inactiveCount(): number {
    return this.currentRecords.filter(
      record => !record.active
    ).length;
  }

  get totalRecords(): number {
    return Object.values(this.settings).reduce(
      (total, records) => total + records.length,
      0
    );
  }

  get categoryCount(): number {
    return this.categories.length;
  }

  get isEditing(): boolean {
    return this.editingId !== null;
  }

  // ==========================================
  // CATEGORY SELECTION
  // ==========================================

  selectCategory(key: string): void {
    const categoryExists = this.categories.some(
      category => category.key === key
    );

    if (!categoryExists) {
      return;
    }

    this.selectedCategory = key;
    this.searchTerm = '';
    this.closeForm();
    this.clearMessages();
  }

  // ==========================================
  // FORM MANAGEMENT
  // ==========================================

  openAddForm(): void {
    this.editingId = null;

    this.formName = '';
    this.formDescription = '';
    this.formError = '';

    this.showForm = true;
    this.successMessage = '';
  }

  openEditForm(record: SettingRecord): void {
    this.editingId = record.id;

    this.formName = record.name;
    this.formDescription = record.description;

    this.formError = '';
    this.successMessage = '';

    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;

    this.editingId = null;

    this.formName = '';
    this.formDescription = '';
    this.formError = '';
  }

  // ==========================================
  // SAVE RECORD
  // ==========================================

  saveRecord(): void {
    const name = this.formName.trim();
    const description = this.formDescription.trim();

    if (!name) {
      this.formError =
        `Please enter a ${this.currentCategory.singular.toLowerCase()} name.`;
      return;
    }

    const duplicate = this.currentRecords.some(record =>
      record.name.trim().toLowerCase() === name.toLowerCase() &&
      record.id !== this.editingId
    );

    if (duplicate) {
      this.formError = 'A record with this name already exists.';
      return;
    }

    const previousSettings = this.cloneSettings();

    if (this.isEditing) {

      this.settings[this.selectedCategory] =
        this.currentRecords.map(record =>
          record.id === this.editingId
            ? {
                ...record,
                name,
                description
              }
            : record
        );

      this.successMessage =
        `${this.currentCategory.singular} updated successfully.`;

    } else {

      const newRecord: SettingRecord = {
        id: this.generateId(),
        name,
        description,
        active: true,
        createdAt: new Date().toISOString()
      };

      this.settings[this.selectedCategory] = [
        newRecord,
        ...this.currentRecords
      ];

      this.successMessage =
        `${this.currentCategory.singular} added successfully.`;
    }

    if (!this.persistSettings()) {
      this.settings = previousSettings;
      this.successMessage = '';
      this.formError = 'Unable to save settings in this browser.';
      return;
    }

    this.closeForm();
  }

  // ==========================================
  // ACTIVATE / DEACTIVATE RECORD
  // ==========================================

  toggleStatus(record: SettingRecord): void {
    const previousSettings = this.cloneSettings();

    this.settings[this.selectedCategory] =
      this.currentRecords.map(item =>
        item.id === record.id
          ? {
              ...item,
              active: !item.active
            }
          : item
      );

    if (!this.persistSettings()) {
      this.settings = previousSettings;
      this.successMessage = '';
      this.formError = 'Unable to update record status.';
      return;
    }

    this.formError = '';

    this.successMessage = record.active
      ? `${record.name} deactivated successfully.`
      : `${record.name} activated successfully.`;
  }

  // ==========================================
  // DELETE RECORD
  // ==========================================

  deleteRecord(record: SettingRecord): void {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${record.name}"?`
    );

    if (!confirmed) {
      return;
    }

    const previousSettings = this.cloneSettings();

    this.settings[this.selectedCategory] =
      this.currentRecords.filter(
        item => item.id !== record.id
      );

    if (!this.persistSettings()) {
      this.settings = previousSettings;
      this.successMessage = '';
      this.formError = 'Unable to delete this record.';
      return;
    }

    this.formError = '';
    this.successMessage =
      `${record.name} deleted successfully.`;
  }

  // ==========================================
  // TRACK BY
  // ==========================================

  trackByRecord(
    _index: number,
    record: SettingRecord
  ): number {
    return record.id;
  }

  trackByCategory(
    _index: number,
    category: SettingCategory
  ): string {
    return category.key;
  }

  // ==========================================
  // LOCAL STORAGE
  // ==========================================

  private loadSettings(): void {
    const savedData = this.readStoredSettings();

    if (savedData) {
      this.settings = savedData;
    } else {
      this.settings = this.getDefaultSettings();
      this.persistSettings();
    }

    // Ensure newly added categories are initialized.
    for (const category of this.categories) {
      if (!Array.isArray(this.settings[category.key])) {
        this.settings[category.key] = [];
      }
    }
  }

  private readStoredSettings():
    Record<string, SettingRecord[]> | null {

    try {
      const saved = localStorage.getItem(this.storageKey);

      if (!saved) {
        return null;
      }

      const parsed: unknown = JSON.parse(saved);

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        return null;
      }

      const result: Record<string, SettingRecord[]> = {};

      for (const category of this.categories) {
        const records = (
          parsed as Record<string, unknown>
        )[category.key];

        if (!Array.isArray(records)) {
          result[category.key] = [];
          continue;
        }

        result[category.key] = records
          .filter((record: any) =>
            record &&
            typeof record.id === 'number' &&
            typeof record.name === 'string'
          )
          .map((record: any) => ({
            id: record.id,
            name: record.name,
            description:
              typeof record.description === 'string'
                ? record.description
                : '',
            active: record.active !== false,
            createdAt:
              typeof record.createdAt === 'string'
                ? record.createdAt
                : new Date().toISOString()
          }));
      }

      return result;

    } catch (error) {
      console.error('Error loading system settings:', error);
      return null;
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
      console.error('Error saving system settings:', error);
      return false;
    }
  }

  // ==========================================
  // DEFAULT SETTINGS
  // ==========================================

  private getDefaultSettings():
    Record<string, SettingRecord[]> {

    const makeRecords = (
      names: string[]
    ): SettingRecord[] => {

      return names.map((name, index) => ({
        id: this.generateId() + index,
        name,
        description: '',
        active: true,
        createdAt: new Date().toISOString()
      }));
    };

    return {
      transactionTypes: makeRecords([
        'Cash',
        'Credit'
      ]),

      sponsors: makeRecords([
        'CASH',
        'NHIF',
        'PRIVATE',
        'OTHER'
      ]),

      medicineCategories: makeRecords([
        'Tablet',
        'Capsule',
        'Sachet',
        'Eye Drops'
      ]),

      dispensingLocations: makeRecords([
        'GENERAL DISPENSING',
        'EYE PHARMACY'
      ]),

      subDepartments: makeRecords([
        'GENERAL DISPENSING',
        'OUTPATIENT'
      ]),

      billingTypes: makeRecords([
        'Outpatient Cash',
        'Outpatient Credit',
        'Insurance'
      ]),

      checkInTypes: makeRecords([
        'Pharmacy',
        'Outpatient',
        'Emergency'
      ]),

      consultants: makeRecords([
        'Dr. John',
        'Dr. Mary'
      ]),

      clinics: makeRecords([
        'General Clinic',
        'Eye Clinic'
      ])
    };
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================

  private generateId(): number {
    return Date.now() * 1000 +
      Math.floor(Math.random() * 1000);
  }

  private cloneSettings(): Record<string, SettingRecord[]> {
    return JSON.parse(
      JSON.stringify(this.settings)
    ) as Record<string, SettingRecord[]>;
  }

  private clearMessages(): void {
    this.formError = '';
    this.successMessage = '';
  }
}
