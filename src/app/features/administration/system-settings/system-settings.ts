
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  RouterLink,
  RouterLinkActive
} from '@angular/router';
import {
  EMPTY,
  expand,
  reduce
} from 'rxjs';

import { ApiService } from '../../../core/services/api.service';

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

interface SettingApiRecord {
  id: number;
  category: string;
  name: string;
  description: string;
  active?: boolean;
  is_active?: boolean;
  createdAt?: string;
  created_at?: string;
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

  private readonly api = inject(ApiService);
  private readonly endpoint = 'administration/settings/';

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
      key: 'units',
      label: 'Medicine Units',
      singular: 'Medicine Unit',
      icon: 'bi-rulers',
      description: 'Manage medicine measurement and packaging units.'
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
    },
    {
      key: 'reorderLevel',
      label: 'Reorder Level',
      singular: 'Reorder Level',
      icon: 'bi-box-seam',
      description: 'Set the minimum stock quantity used to identify low-stock medicines.'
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

  loading = false;
  saving = false;

  ngOnInit(): void {
    this.loadSettings();
  }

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

  openAddForm(): void {
    if (this.selectedCategory === 'reorderLevel') {
      const existing = this.currentRecords[0];

      if (existing) {
        this.openEditForm(existing);
        return;
      }
    }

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

  saveRecord(): void {
    const name = this.formName.trim();
    const description = this.formDescription.trim();

    if (!name) {
      this.formError =
        `Please enter a ${this.currentCategory.singular.toLowerCase()} name.`;
      return;
    }

    if (this.selectedCategory === 'reorderLevel') {
      const value = Number(name);

      if (
        !Number.isFinite(value) ||
        value < 0 ||
        !Number.isInteger(value)
      ) {
        this.formError =
          'Reorder Level must be a whole number equal to or greater than zero.';
        return;
      }

      if (
        this.currentRecords.some(
          record => record.id !== this.editingId
        )
      ) {
        this.formError =
          'Only one Reorder Level configuration is allowed. Edit the existing record.';
        return;
      }
    }

    const duplicate = this.currentRecords.some(record =>
      record.name.trim().toLowerCase() === name.toLowerCase() &&
      record.id !== this.editingId
    );

    if (duplicate) {
      this.formError = 'A record with this name already exists.';
      return;
    }

    const payload = {
      category: this.selectedCategory,
      name,
      description,
      is_active: this.isEditing
        ? this.currentRecords.find(
            record => record.id === this.editingId
          )?.active ?? true
        : true
    };

    this.saving = true;
    this.formError = '';

    const request = this.isEditing
      ? this.api.put<SettingApiRecord>(
          `${this.endpoint}${this.editingId}/`,
          payload
        )
      : this.api.post<SettingApiRecord>(
          this.endpoint,
          payload
        );

    request.subscribe({
      next: () => {
        this.saving = false;

        this.successMessage = this.isEditing
          ? `${this.currentCategory.singular} updated successfully.`
          : `${this.currentCategory.singular} added successfully.`;

        this.closeForm();
        this.loadSettings();
      },
      error: error => {
        this.saving = false;
        this.formError = this.getErrorMessage(
          error,
          'Unable to save system setting.'
        );
      }
    });
  }

  toggleStatus(record: SettingRecord): void {
    const newStatus = !record.active;

    this.api.patch<SettingApiRecord>(
      `${this.endpoint}${record.id}/`,
      {
        is_active: newStatus
      }
    ).subscribe({
      next: () => {
        this.successMessage = newStatus
          ? `${record.name} activated successfully.`
          : `${record.name} deactivated successfully.`;

        this.loadSettings();
      },
      error: error => {
        this.formError = this.getErrorMessage(
          error,
          'Unable to update record status.'
        );
      }
    });
  }

  deleteRecord(record: SettingRecord): void {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${record.name}"?`
    );

    if (!confirmed) {
      return;
    }

    this.api.delete<void>(
      `${this.endpoint}${record.id}/`
    ).subscribe({
      next: () => {
        this.formError = '';
        this.successMessage =
          `${record.name} deleted successfully.`;

        this.loadSettings();
      },
      error: error => {
        this.formError = this.getErrorMessage(
          error,
          'Unable to delete this record.'
        );
      }
    });
  }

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

  private loadSettings(): void {
    this.loading = true;

    for (const category of this.categories) {
      if (!Array.isArray(this.settings[category.key])) {
        this.settings[category.key] = [];
      }
    }

    this.api.get<any>(this.endpoint).pipe(
      expand((page: any) => {
        if (page?.next) {
          return this.api.get<any>(page.next);
        }

        return EMPTY;
      }),
      reduce(
        (all: SettingApiRecord[], page: any) =>
          all.concat(this.extractRecords(page)),
        [] as SettingApiRecord[]
      )
    ).subscribe({
      next: records => {
        const grouped: Record<string, SettingRecord[]> = {};

        for (const category of this.categories) {
          grouped[category.key] = [];
        }

        for (const record of records) {
          if (!grouped[record.category]) {
            continue;
          }

          grouped[record.category].push({
            id: record.id,
            name: record.name,
            description: record.description ?? '',
            active: record.is_active ?? record.active ?? false,
            createdAt:
              record.createdAt ??
              record.created_at ??
              ''
          });
        }

        this.settings = grouped;
        this.loading = false;
      },
      error: error => {
        this.loading = false;

        this.formError = this.getErrorMessage(
          error,
          'Unable to load system settings from database.'
        );

        console.error('System settings loading error:', error);
      }
    });
  }

  private extractRecords(page: any): SettingApiRecord[] {
    if (Array.isArray(page)) {
      return page;
    }

    if (Array.isArray(page?.results)) {
      return page.results;
    }

    return [];
  }

  private getErrorMessage(
    error: any,
    fallback: string
  ): string {
    const data = error?.error;

    if (typeof data === 'string') {
      return data;
    }

    if (data?.detail) {
      return data.detail;
    }

    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0];

      if (firstKey) {
        const value = data[firstKey];

        if (Array.isArray(value)) {
          return String(value[0]);
        }

        if (typeof value === 'string') {
          return value;
        }
      }
    }

    return fallback;
  }

  private clearMessages(): void {
    this.formError = '';
    this.successMessage = '';
  }
}
