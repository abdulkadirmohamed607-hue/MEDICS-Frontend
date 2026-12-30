import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  PLATFORM_ID,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, firstValueFrom } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';

// =========================================================
// TYPES
// =========================================================

type BillingTab =
  | 'Free Item'
  | 'Not Approved'
  | 'Not Dispensed'
  | 'Sent to Cashier'
  | 'Partially Dispensed';

type SubModule =
  | 'customers'
  | 'billing'
  | 'add-customer';

type PaginationSection =
  | 'customers'
  | 'billing'
  | 'pharmacy'
  | 'removed'
  | 'history';

interface Customer {
  id: number;
  name: string;
  patientNumber: string;
  age: number;
  gender: string;
  phone: string;
  sponsor: string;
  billingType: string;
}

interface NewCustomer {
  name: string;
  age: number | null;
  gender: string;
  phone: string;
  sponsor: string;
  billingType: string;
}

interface PharmacyItem {
  id: number;
  name: string;
  barcode: string;
  category: string;
  location: string;
  price: number;
  stock: number;
  quantity: number;
}

interface BillingItem {
  id: number;
  medicineId: number;
  itemName: string;
  barcode: string;
  dosage: string;
  diseaseCode: string;
  doseQty: number;
  dispenseQty: number;
  duration: string;
  previousQty: number;
  remainingQty: number;
  balance: number;
  price: number;
  subtotal: number;
  dateSent: string;
  orderBy: string;
  status: BillingTab;
}

interface ReceiptItem {
  itemName: string;
  barcode: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface PaymentReceipt {
  receiptNumber: string;
  date: string;
  customerName: string;
  patientNumber: string;
  billingType: string;
  sponsor: string;
  items: ReceiptItem[];
  totalAmount: number;
  amountReceived: number;
  change: number;
}

interface CustomerApi {
  id: number;
  patient_number: string;
  name: string;
  age: number | null;
  gender: string;
  phone: string;
  sponsor: string;
  billing_type: string;
  is_active: boolean;
}

interface MedicineApi {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  selling_price: string | number;
  expiry_date: string | null;
  classification: string;
  status: string;
}

interface BillingItemApi {
  id: number;
  billing: number;
  medicine: number;
  medicine_name: string;
  medicine_code: string;
  available_stock: number;
  dosage: string;
  disease_code: string;
  dose_quantity: number;
  dispense_quantity: number;
  dispensed_quantity: number;
  duration: string;
  previous_qty: number;
  remaining_qty: number;
  price: string | number;
  subtotal: string | number;
  order_by: string;
  status: string;
  is_free: boolean;
  date: string;
}

interface BillingApi {
  id: number;
  customer: number;
  customer_name: string;
  patient_number: string;
  billing_number: string;
  sub_department: string;
  billing_type: string;
  sponsor: string;
  check_in_type: string;
  consultant: string;
  clinic: string;
  clinic_location: string;
  department: string;
  claim_form_number: string;
  status: string;
  items: BillingItemApi[];
  total_amount: string | number;
}

interface PaymentApi {
  id: number;
  billing: number;
  billing_number: string;
  customer_name: string;
  payment_number: string;
  amount_due: string | number;
  amount_received: string | number;
  balance: string | number;
  change: string | number;
  payment_method: string;
  reference_number: string;
  status: string;
}

interface ReceiptApi {
  id: number;
  receipt_number: string;
  payment: number;
  payment_number: string;
  billing_number: string;
  customer_name: string;
  amount_due: string | number;
  amount_received: string | number;
  issued_at: string;
}

interface ApiList<T> {
  results?: T[];
  count?: number;
}

// =========================================================
// COMPONENT
// =========================================================

@Component({
  selector: 'app-pos-customers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Customers implements OnInit {

  private readonly api = inject(ApiService);

  private readonly cdr = inject(ChangeDetectorRef);

  private readonly platformId = inject(PLATFORM_ID);

  // =========================================================
  // LOADING FLAGS
  // =========================================================

  private customersLoaded = false;
  private customersLoading = false;

  private medicinesLoaded = false;
  private medicinesLoading = false;

  private billingLoading = false;

  // =========================================================
  // API ENDPOINTS
  // =========================================================

  private readonly endpoints = {
    customers: 'pos/customers/',
    medicines: 'pos/medicines/',
    billings: 'pos/billings/',
    billingItems: 'pos/billing-items/',
    payments: 'pos/payments/',
    receipts: 'pos/receipts/'
  };

  // =========================================================
  // CURRENT TRANSACTION
  // =========================================================

  currentBillingId: number | null = null;

  currentBillingNumber = '';

  currentBillingStatus = '';

  loading = false;

  saving = false;

  paymentMethod = 'Cash';

  referenceNumber = '';

  activeSubModule: SubModule = 'customers';

  // =========================================================
  // PAGINATION
  // =========================================================

  readonly pageSize = 10;

  customerPage = 1;

  billingPage = 1;

  pharmacyPage = 1;

  removedItemsPage = 1;

  historyPage = 1;

  get Math() {
    return Math;
  }

  // =========================================================
  // CUSTOMERS
  // =========================================================

  customers: Customer[] = [];

  selectedCustomer: Customer | null = null;

  customerSearch = '';

  newCustomer: NewCustomer = this.createEmptyCustomer();

  // =========================================================
  // BILLING INFORMATION
  // =========================================================

  billingType = 'Outpatient Cash';

  sponsorType = 'CASH';

  checkInType = 'Pharmacy';

  consultant = '';

  clinic = 'EYE CLINIC';

  clinicLocation = 'EYE';

  department = 'EYE';

  claimFormNumber = '';

  billingTabs: BillingTab[] = [
    'Free Item',
    'Not Approved',
    'Not Dispensed',
    'Sent to Cashier',
    'Partially Dispensed'
  ];

  activeBillingTab: BillingTab = 'Not Approved';

  billingItems: BillingItem[] = [];

  removedItems: BillingItem[] = [];

  medicationHistory: BillingItem[] = [];

  // =========================================================
  // MODALS
  // =========================================================

  showRemovedItems = false;

  showMedicationHistory = false;

  showAddItemModal = false;

  showPaymentModal = false;

  showReceiptModal = false;

  paymentReceived = 0;

  paymentReceipt: PaymentReceipt | null = null;

  // =========================================================
  // PHARMACY FILTERS
  // =========================================================

  transactionType = 'Cash';

  modalSponsorType = 'CASH';

  selectedCategory = '';

  selectedLocation = '';

  itemSearch = '';

  pharmacyItems: PharmacyItem[] = [];

  // =========================================================
  // INITIALIZATION
  // =========================================================

  ngOnInit(): void {

    void this.loadCustomers();

  }

  // =========================================================
  // RESPONSE HELPERS
  // =========================================================

  private markForUpdate(): void {

    this.cdr.markForCheck();

  }

  private getRecords<T>(
    response: T[] | ApiList<T>
  ): T[] {

    if (Array.isArray(response)) {
      return response;
    }

    return response?.results || [];

  }

  private getErrorMessage(error: unknown): string {

    const err = error as {
      error?: unknown;
      message?: string;
    };

    const data = err?.error;

    if (typeof data === 'string') {
      return data;
    }

    if (data && typeof data === 'object') {

      const body = data as Record<string, unknown>;

      if (typeof body['error'] === 'string') {
        return body['error'];
      }

      if (typeof body['detail'] === 'string') {
        return body['detail'];
      }

      const firstKey = Object.keys(body)[0];

      if (firstKey) {

        const value = body[firstKey];

        return Array.isArray(value)
          ? String(value[0])
          : String(value);

      }

    }

    return err?.message || 'An unexpected error occurred.';

  }

  private async request<T>(
    operation: Promise<T>
  ): Promise<T | null> {

    try {

      return await operation;

    } catch (error) {

      alert(this.getErrorMessage(error));

      return null;

    } finally {

      this.markForUpdate();

    }

  }

  private toNumber(
    value: string | number | null | undefined
  ): number {

    const result = Number(value || 0);

    return Number.isFinite(result) ? result : 0;

  }

  // =========================================================
  // CUSTOMER TYPE MAPPING
  // =========================================================

  private toBackendBillingType(value: string): string {

    if (
      value === 'Outpatient Cash' ||
      value === 'Cash'
    ) {
      return 'Cash';
    }

    if (value === 'Insurance') {
      return 'Insurance';
    }

    if (value === 'Credit') {
      return 'Credit';
    }

    return 'Cash';

  }

  private toFrontendBillingType(value: string): string {

    if (value === 'Cash') {
      return 'Outpatient Cash';
    }

    return value;

  }

  // =========================================================
  // CUSTOMER MAPPING
  // =========================================================

  private mapCustomer(customer: CustomerApi): Customer {

    return {
      id: customer.id,
      name: customer.name,
      patientNumber: customer.patient_number,
      age: customer.age || 0,
      gender: customer.gender,
      phone: customer.phone,
      sponsor: customer.sponsor,
      billingType: this.toFrontendBillingType(
        customer.billing_type
      )
    };

  }

  // =========================================================
  // LOAD CUSTOMERS
  // =========================================================

  async loadCustomers(force = false): Promise<void> {

    if (this.customersLoading) {
      return;
    }

    if (this.customersLoaded && !force) {
      return;
    }

    this.customersLoading = true;

    this.loading = true;

    this.markForUpdate();

    try {

      const response = await firstValueFrom(
        this.api.get<CustomerApi[] | ApiList<CustomerApi>>(
          this.endpoints.customers + '?active=true'
        )
      );

      this.customers = this.getRecords(response).map(
        customer => this.mapCustomer(customer)
      );

      this.customersLoaded = true;

      this.customerPage = this.clampPage(
        this.customerPage,
        this.customerPageCount
      );

    } catch (error) {

      this.customersLoaded = false;

      alert(this.getErrorMessage(error));

    } finally {

      this.customersLoading = false;

      this.loading = false;

      this.markForUpdate();

    }

  }

  // =========================================================
  // CUSTOMER SEARCH
  // =========================================================

  async searchCustomers(): Promise<void> {

    const search = this.customerSearch.trim();

    const endpoint = search
      ? `${this.endpoints.customers}?active=true&search=${encodeURIComponent(search)}`
      : `${this.endpoints.customers}?active=true`;

    this.loading = true;

    try {

      const response = await firstValueFrom(
        this.api.get<CustomerApi[] | ApiList<CustomerApi>>(
          endpoint
        )
      );

      this.customers = this.getRecords(response).map(
        customer => this.mapCustomer(customer)
      );

      this.customersLoaded = true;

      this.customerPage = 1;

    } catch (error) {

      alert(this.getErrorMessage(error));

    } finally {

      this.loading = false;

      this.markForUpdate();

    }

  }

  // =========================================================
  // CUSTOMER FILTERING AND PAGINATION
  // =========================================================

  get filteredCustomers(): Customer[] {

    const search = this.customerSearch.trim().toLowerCase();

    if (!search) {
      return this.customers;
    }

    return this.customers.filter(customer =>
      customer.name.toLowerCase().includes(search) ||
      customer.patientNumber.toLowerCase().includes(search) ||
      customer.phone.includes(search)
    );

  }

  get visibleCustomers(): Customer[] {

    return this.paginate(
      this.filteredCustomers,
      this.customerPage
    );

  }

  get customerPageCount(): number {

    return this.getTotalPages(
      this.filteredCustomers.length
    );

  }

  // =========================================================
  // MEDICINE LOADING
  // =========================================================

  async loadMedicines(force = false): Promise<void> {

    if (this.medicinesLoading) {
      return;
    }

    if (this.medicinesLoaded && !force) {
      return;
    }

    this.medicinesLoading = true;

    this.markForUpdate();

    try {

      const response = await firstValueFrom(
        this.api.get<MedicineApi[] | ApiList<MedicineApi>>(
          this.endpoints.medicines
        )
      );

      this.pharmacyItems = this.getRecords(response).map(
        medicine => {

          const existing = this.pharmacyItems.find(
            item => item.id === medicine.id
          );

          return {
            id: medicine.id,
            name: medicine.name,
            barcode: medicine.code,
            category: medicine.category || 'Other',
            location: 'GENERAL DISPENSING',
            price: this.toNumber(medicine.selling_price),
            stock: medicine.quantity,
            quantity: existing?.quantity ?? 1
          };

        }
      );

      this.medicinesLoaded = true;

    } catch (error) {

      this.medicinesLoaded = false;

      alert(this.getErrorMessage(error));

    } finally {

      this.medicinesLoading = false;

      this.markForUpdate();

    }

  }

  // =========================================================
  // BILLING ITEM MAPPING
  // =========================================================

  private mapBillingStatus(status: string): BillingTab {

    switch (status) {

      case 'Free Item':
        return 'Free Item';

      case 'Not Approved':
        return 'Not Approved';

      case 'Approved':
      case 'Not Dispensed':
        return 'Not Dispensed';

      case 'Partially Dispensed':
        return 'Partially Dispensed';

      case 'Dispensed':
      case 'Sent to Cashier':
        return 'Sent to Cashier';

      default:
        return 'Not Approved';

    }

  }

  private mapBillingItem(item: BillingItemApi): BillingItem {

    return {
      id: item.id,
      medicineId: item.medicine,
      itemName: item.medicine_name,
      barcode: item.medicine_code,
      dosage: item.dosage,
      diseaseCode: item.disease_code,
      doseQty: item.dose_quantity,
      dispenseQty: item.dispense_quantity,
      duration: item.duration,
      previousQty: item.dispensed_quantity,
      remainingQty: item.remaining_qty,
      balance: item.remaining_qty,
      price: this.toNumber(item.price),
      subtotal: this.toNumber(item.subtotal),
      dateSent: item.date,
      orderBy: item.order_by,
      status: this.mapBillingStatus(item.status)
    };

  }

  // =========================================================
  // LOAD CUSTOMER BILLINGS
  // =========================================================

  private async loadCustomerBilling(
    customerId: number
  ): Promise<void> {

    if (this.billingLoading) {
      return;
    }

    this.billingLoading = true;

    this.markForUpdate();

    const endpoint =
      `${this.endpoints.billings}?customer=${customerId}`;

    try {

      const response = await firstValueFrom(
        this.api.get<BillingApi[] | ApiList<BillingApi>>(
          endpoint
        )
      );

      const billings = this.getRecords(response);

      const current = billings.find(
        billing => billing.status === 'Not Approved'
      );

      if (!current) {

        this.currentBillingId = null;

        this.currentBillingNumber = '';

        this.currentBillingStatus = '';

        this.billingItems = [];

        return;

      }

      this.currentBillingId = current.id;

      this.currentBillingNumber = current.billing_number;

      this.currentBillingStatus = current.status;

      this.billingItems = (current.items || []).map(
        item => this.mapBillingItem(item)
      );

    } catch (error) {

      alert(this.getErrorMessage(error));

    } finally {

      this.billingLoading = false;

      this.markForUpdate();

    }

  }

  // =========================================================
  // CUSTOMER CREATION
  // =========================================================

  private createEmptyCustomer(): NewCustomer {

    return {
      name: '',
      age: null,
      gender: '',
      phone: '',
      sponsor: 'CASH',
      billingType: 'Outpatient Cash'
    };

  }

  openAddCustomer(): void {

    this.newCustomer = this.createEmptyCustomer();

    this.activeSubModule = 'add-customer';

    this.markForUpdate();

  }

  async saveNewCustomer(): Promise<void> {

    const name = this.newCustomer.name.trim();

    if (!name) {
      alert('Please enter customer name.');
      return;
    }

    if (!this.newCustomer.gender) {
      alert('Please select customer gender.');
      return;
    }

    if (
      this.newCustomer.age !== null &&
      this.newCustomer.age < 0
    ) {
      alert('Please enter a valid age.');
      return;
    }

    const payload = {
      name,
      age: this.newCustomer.age,
      gender: this.newCustomer.gender,
      phone: this.newCustomer.phone.trim(),
      sponsor: this.newCustomer.sponsor,
      billing_type: this.toBackendBillingType(
        this.newCustomer.billingType
      )
    };

    this.saving = true;

    this.markForUpdate();

    try {

      const response = await firstValueFrom(
        this.api.post<CustomerApi>(
          this.endpoints.customers,
          payload
        )
      );

      const customer = this.mapCustomer(response);

      this.customers.unshift(customer);

      this.customersLoaded = true;

      this.customerSearch = '';

      this.customerPage = 1;

      this.newCustomer = this.createEmptyCustomer();

      this.activeSubModule = 'customers';

      alert('Customer added successfully.');

    } catch (error) {

      alert(this.getErrorMessage(error));

    } finally {

      this.saving = false;

      this.markForUpdate();

    }

  }

  cancelAddCustomer(): void {

    this.newCustomer = this.createEmptyCustomer();

    this.activeSubModule = 'customers';

    this.markForUpdate();

  }

  // =========================================================
  // OPEN CUSTOMER
  // =========================================================

  async openCustomer(customer: Customer): Promise<void> {

    this.selectedCustomer = customer;

    this.activeSubModule = 'billing';

    this.billingType = customer.billingType;

    this.sponsorType = customer.sponsor;

    this.activeBillingTab = 'Not Approved';

    this.billingPage = 1;

    this.showRemovedItems = false;

    this.showMedicationHistory = false;

    this.showAddItemModal = false;

    this.removedItems = [];

    this.medicationHistory = [];

    this.billingItems = [];

    this.currentBillingId = null;

    this.currentBillingNumber = '';

    this.currentBillingStatus = '';

    this.closePaymentModal();

    this.closeReceiptModal();

    this.markForUpdate();

    await this.loadCustomerBilling(customer.id);

  }

  backToCustomers(): void {

    this.activeSubModule = 'customers';

    this.selectedCustomer = null;

    this.currentBillingId = null;

    this.currentBillingNumber = '';

    this.currentBillingStatus = '';

    this.billingItems = [];

    this.showAddItemModal = false;

    this.closePaymentModal();

    this.closeReceiptModal();

    void this.loadCustomers(true);

    this.markForUpdate();

  }

  // =========================================================
  // CREATE BILLING WHEN REQUIRED
  // =========================================================

  private async ensureBilling(): Promise<number | null> {

    if (this.currentBillingId) {
      return this.currentBillingId;
    }

    if (!this.selectedCustomer) {

      alert('Please select a customer first.');

      return null;

    }

    const payload = {
      customer: this.selectedCustomer.id,
      sub_department: this.department,
      billing_type: this.toBackendBillingType(this.billingType),
      sponsor: this.sponsorType,
      check_in_type: this.checkInType,
      consultant: this.consultant,
      clinic: this.clinic,
      clinic_location: this.clinicLocation,
      department: this.department,
      claim_form_number: this.claimFormNumber
    };

    const response = await this.request(
      firstValueFrom(
        this.api.post<BillingApi>(
          this.endpoints.billings,
          payload
        )
      )
    );

    if (!response) {
      return null;
    }

    this.currentBillingId = response.id;

    this.currentBillingNumber = response.billing_number;

    this.currentBillingStatus = response.status;

    this.markForUpdate();

    return response.id;

  }

  // =========================================================
  // BILLING FILTERING AND PAGINATION
  // =========================================================

  get filteredBillingItems(): BillingItem[] {

    return this.billingItems.filter(item =>
      this.activeBillingTab === 'Free Item'
        ? item.price === 0
        : item.status === this.activeBillingTab
    );

  }

  get visibleBillingItems(): BillingItem[] {

    return this.paginate(
      this.filteredBillingItems,
      this.billingPage
    );

  }

  get billingPageCount(): number {

    return this.getTotalPages(
      this.filteredBillingItems.length
    );

  }

  // =========================================================
  // PHARMACY FILTERING AND PAGINATION
  // =========================================================

  get filteredPharmacyItems(): PharmacyItem[] {

    const search = this.itemSearch.trim().toLowerCase();

    return this.pharmacyItems.filter(item => {

      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.barcode.toLowerCase().includes(search);

      const matchesCategory =
        !this.selectedCategory ||
        item.category === this.selectedCategory;

      const matchesLocation =
        !this.selectedLocation ||
        item.location === this.selectedLocation;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesLocation
      );

    });

  }

  get visiblePharmacyItems(): PharmacyItem[] {

    return this.paginate(
      this.filteredPharmacyItems,
      this.pharmacyPage
    );

  }

  get pharmacyPageCount(): number {

    return this.getTotalPages(
      this.filteredPharmacyItems.length
    );

  }

  // =========================================================
  // REMOVED ITEMS PAGINATION
  // =========================================================

  get visibleRemovedItems(): BillingItem[] {

    return this.paginate(
      this.removedItems,
      this.removedItemsPage
    );

  }

  get removedItemsPageCount(): number {

    return this.getTotalPages(
      this.removedItems.length
    );

  }

  // =========================================================
  // MEDICATION HISTORY PAGINATION
  // =========================================================

  get visibleMedicationHistory(): BillingItem[] {

    return this.paginate(
      this.medicationHistory,
      this.historyPage
    );

  }

  get historyPageCount(): number {

    return this.getTotalPages(
      this.medicationHistory.length
    );

  }

  // =========================================================
  // PAGINATION HELPERS
  // =========================================================

  private paginate<T>(
    items: T[],
    page: number
  ): T[] {

    const start = (page - 1) * this.pageSize;

    return items.slice(
      start,
      start + this.pageSize
    );

  }

  private getTotalPages(totalRecords: number): number {

    return Math.max(
      1,
      Math.ceil(totalRecords / this.pageSize)
    );

  }

  private clampPage(
    page: number,
    totalPages: number
  ): number {

    return Math.min(
      Math.max(1, page),
      totalPages
    );

  }

  changePage(
    section: PaginationSection,
    page: number
  ): void {

    switch (section) {

      case 'customers':

        this.customerPage = this.clampPage(
          page,
          this.customerPageCount
        );

        break;

      case 'billing':

        this.billingPage = this.clampPage(
          page,
          this.billingPageCount
        );

        break;

      case 'pharmacy':

        this.pharmacyPage = this.clampPage(
          page,
          this.pharmacyPageCount
        );

        break;

      case 'removed':

        this.removedItemsPage = this.clampPage(
          page,
          this.removedItemsPageCount
        );

        break;

      case 'history':

        this.historyPage = this.clampPage(
          page,
          this.historyPageCount
        );

        break;

    }

    this.markForUpdate();

  }

  // =========================================================
  // BILLING TOTALS
  // =========================================================

  get billingTotal(): number {

    return this.billingItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

  }

  get visibleItemsTotal(): number {

    return this.filteredBillingItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

  }

  get totalQuantity(): number {

    return this.filteredBillingItems.reduce(
      (sum, item) => sum + item.dispenseQty,
      0
    );

  }

  get modalTotal(): number {

    return this.filteredPharmacyItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

  }

  get modalTotalQuantity(): number {

    return this.filteredPharmacyItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

  }

  // =========================================================
  // PAYMENT CALCULATIONS
  // =========================================================

  get cashierItems(): BillingItem[] {

    return this.billingItems.filter(
      item => item.status === 'Sent to Cashier'
    );

  }

  get paymentAmountDue(): number {

    return this.cashierItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

  }

  get paymentChange(): number {

    return Math.max(
      0,
      Number(this.paymentReceived || 0) -
      this.paymentAmountDue
    );

  }

  get paymentBalance(): number {

    return Math.max(
      0,
      this.paymentAmountDue -
      Number(this.paymentReceived || 0)
    );

  }

  // =========================================================
  // BILLING TABS
  // =========================================================

  setBillingTab(tab: BillingTab): void {

    this.activeBillingTab = tab;

    this.billingPage = 1;

    this.markForUpdate();

  }

  getTabCount(tab: BillingTab): number {

    return tab === 'Free Item'
      ? this.billingItems.filter(
          item => item.price === 0
        ).length
      : this.billingItems.filter(
          item => item.status === tab
        ).length;

  }

  // =========================================================
  // PHARMACY MODAL
  // =========================================================

  openAddItem(): void {

    this.transactionType = 'Cash';

    this.modalSponsorType = this.sponsorType;

    this.selectedCategory = '';

    this.selectedLocation = '';

    this.itemSearch = '';

    this.pharmacyPage = 1;

    this.pharmacyItems.forEach(
      item => item.quantity = 0
    );

    this.showAddItemModal = true;

    this.markForUpdate();

    void this.loadMedicines();

  }

  closeAddItem(): void {

    this.showAddItemModal = false;

    this.markForUpdate();

  }

  increaseItemQuantity(item: PharmacyItem): void {

    if (item.quantity < item.stock) {

      item.quantity++;

      this.markForUpdate();

    }

  }

  decreaseItemQuantity(item: PharmacyItem): void {

    if (item.quantity > 0) {

      item.quantity--;

      this.markForUpdate();

    }

  }

  // =========================================================
  // ADD MEDICINE TO BILLING
  // =========================================================

  async addPharmacyItem(
    item: PharmacyItem
  ): Promise<void> {

    if (!this.selectedCustomer) {

      alert('Please select a customer first.');

      return;

    }

    if (
      item.quantity < 1 ||
      item.quantity > item.stock
    ) {

      alert('Invalid quantity or insufficient stock.');

      return;

    }

    const billingId = await this.ensureBilling();

    if (!billingId) {
      return;
    }

    const existingItem = this.billingItems.find(
      current =>
        current.medicineId === item.id &&
        current.status === 'Not Approved'
    );

    if (existingItem) {

      const newQuantity =
        existingItem.dispenseQty + item.quantity;

      const response = await this.request(
        firstValueFrom(
          this.api.patch<BillingItemApi>(
            `${this.endpoints.billingItems}${existingItem.id}/`,
            {
              dispense_quantity: newQuantity,
              dose_quantity: newQuantity
            }
          )
        )
      );

      if (!response) {
        return;
      }

      Object.assign(
        existingItem,
        this.mapBillingItem(response)
      );

    } else {

      const payload = {
        billing: billingId,
        medicine: item.id,
        dosage: '',
        disease_code: '',
        dose_quantity: item.quantity,
        dispense_quantity: item.quantity,
        duration: '',
        order_by: 'Pharmacy',
        is_free: false
      };

      const response = await this.request(
        firstValueFrom(
          this.api.post<BillingItemApi>(
            this.endpoints.billingItems,
            payload
          )
        )
      );

      if (!response) {
        return;
      }

      this.billingItems.push(
        this.mapBillingItem(response)
      );

    }

    item.quantity = 0;

    await this.loadMedicines(true);

    this.billingPage = 1;

    this.markForUpdate();

  }

  async addAllSelectedItems(): Promise<void> {

    const selectedItems = this.filteredPharmacyItems.filter(
      item => item.quantity > 0
    );

    if (!selectedItems.length) {

      alert('Please select at least one item.');

      return;

    }

    for (const item of selectedItems) {

      await this.addPharmacyItem(item);

    }

    this.closeAddItem();

  }

  // =========================================================
  // REMOVE BILLING ITEM
  // =========================================================

  async removeBillingItem(
    item: BillingItem
  ): Promise<void> {

    try {

      await firstValueFrom(
        this.api.delete<void>(
          `${this.endpoints.billingItems}${item.id}/`
        )
      );

      this.removedItems.unshift({ ...item });

      this.removedItemsPage = 1;

      this.billingItems = this.billingItems.filter(
        current => current.id !== item.id
      );

      if (this.billingPage > this.billingPageCount) {
        this.billingPage = this.billingPageCount;
      }

      await this.loadMedicines(true);

    } catch (error) {

      alert(this.getErrorMessage(error));

    } finally {

      this.markForUpdate();

    }

  }

  // =========================================================
  // RESTORE REMOVED ITEM
  // =========================================================

  async restoreRemovedItem(
    item: BillingItem
  ): Promise<void> {

    if (!this.currentBillingId) {

      alert('Billing information is missing.');

      return;

    }

    const response = await this.request(
      firstValueFrom(
        this.api.post<BillingItemApi>(
          this.endpoints.billingItems,
          {
            billing: this.currentBillingId,
            medicine: item.medicineId,
            dosage: item.dosage,
            disease_code: item.diseaseCode,
            dose_quantity: item.dispenseQty,
            dispense_quantity: item.dispenseQty,
            duration: item.duration,
            order_by: item.orderBy,
            is_free: item.price === 0
          }
        )
      )
    );

    if (!response) {
      return;
    }

    this.billingItems.push(
      this.mapBillingItem(response)
    );

    this.removedItems = this.removedItems.filter(
      current => current !== item
    );

    this.billingPage = 1;

    await this.loadMedicines(true);

    this.markForUpdate();

  }

  // =========================================================
  // APPROVE BILLING
  // =========================================================

  async approveItem(item: BillingItem): Promise<void> {

    if (item.status !== 'Not Approved') {
      return;
    }

    await this.approveAllItems();

  }

  async approveAllItems(): Promise<void> {

    if (!this.currentBillingId) {

      alert('There is no billing to approve.');

      return;

    }

    if (!this.billingItems.length) {

      alert('Add at least one medicine before approval.');

      return;

    }

    const response = await this.request(
      firstValueFrom(
        this.api.post<{
          message?: string;
          status?: string;
        }>(
          `${this.endpoints.billings}${this.currentBillingId}/approve/`,
          {}
        )
      )
    );

    if (!response) {
      return;
    }

    this.currentBillingStatus = 'Approved';

    this.billingItems.forEach(item => {

      if (item.status === 'Not Approved') {
        item.status = 'Not Dispensed';
      }

    });

    this.activeBillingTab = 'Not Dispensed';

    this.billingPage = 1;

    alert('Billing and all items approved successfully.');

    this.markForUpdate();

  }

  // =========================================================
  // DISPENSE MEDICINES
  // =========================================================

  async dispenseMedication(): Promise<void> {

    if (!this.currentBillingId) {

      alert('Billing information is missing.');

      return;

    }

    const items = this.billingItems.filter(item =>
      item.status === 'Not Dispensed' ||
      item.status === 'Partially Dispensed'
    );

    if (!items.length) {

      alert('There are no approved items to dispense.');

      return;

    }

    for (const item of items) {

      const quantity = item.remainingQty > 0
        ? item.remainingQty
        : item.dispenseQty - item.previousQty;

      if (quantity <= 0) {
        continue;
      }

      const response = await this.request(
        firstValueFrom(
          this.api.post<{
            total_dispensed: number;
            remaining_quantity: number;
            item_status: string;
          }>(
            `${this.endpoints.billingItems}${item.id}/dispense/`,
            { quantity }
          )
        )
      );

      if (!response) {

        await this.loadMedicines(true);

        return;

      }

      item.previousQty = response.total_dispensed;

      item.remainingQty = response.remaining_quantity;

      item.balance = response.remaining_quantity;

      item.status = response.item_status === 'Dispensed'
        ? 'Sent to Cashier'
        : 'Partially Dispensed';

      this.medicationHistory.unshift({ ...item });

    }

    this.historyPage = 1;

    this.billingPage = 1;

    await this.loadMedicines(true);

    this.activeBillingTab = 'Sent to Cashier';

    alert('Medication dispensing completed successfully.');

    this.markForUpdate();

  }

  // =========================================================
  // SEND BILLING TO CASHIER
  // =========================================================

  async sendToCashier(): Promise<void> {

    if (!this.currentBillingId) {

      alert('Billing information is missing.');

      return;

    }

    const items = this.billingItems.filter(
      item => item.status === 'Sent to Cashier'
    );

    if (!items.length) {

      alert('No dispensed items available to send to cashier.');

      return;

    }

    const response = await this.request(
      firstValueFrom(
        this.api.post<{ status: string }>(
          `${this.endpoints.billings}${this.currentBillingId}/send_to_cashier/`,
          {}
        )
      )
    );

    if (!response) {
      return;
    }

    this.currentBillingStatus = response.status;

    alert('Billing sent to cashier successfully.');

    this.activeBillingTab = 'Sent to Cashier';

    this.billingPage = 1;

    this.markForUpdate();

  }

  // =========================================================
  // OPEN PAYMENT MODAL
  // =========================================================

  makePayment(): void {

    this.openPaymentModal();

  }

  openPaymentModal(): void {

    if (!this.selectedCustomer) {

      alert('Please select a customer first.');

      return;

    }

    if (!this.currentBillingId) {

      alert('Billing information is missing.');

      return;

    }

    if (this.currentBillingStatus !== 'Sent to Cashier') {

      alert('Billing must be sent to cashier before payment.');

      return;

    }

    if (this.cashierItems.length === 0) {

      alert('There are no items sent to cashier for payment.');

      return;

    }

    this.paymentReceived = 0;

    this.paymentMethod = 'Cash';

    this.referenceNumber = '';

    this.showPaymentModal = true;

    this.markForUpdate();

  }

  closePaymentModal(): void {

    this.showPaymentModal = false;

    this.paymentReceived = 0;

    this.markForUpdate();

  }

  // =========================================================
  // CONFIRM PAYMENT
  // =========================================================

  async confirmPayment(): Promise<void> {

    const amountReceived = Number(
      this.paymentReceived || 0
    );

    const amountDue = this.paymentAmountDue;

    if (!this.currentBillingId) {

      alert('Billing information is missing.');

      return;

    }

    if (amountDue <= 0) {

      alert('There are no items available for payment.');

      return;

    }

    if (
      !Number.isFinite(amountReceived) ||
      amountReceived <= 0
    ) {

      alert('Please enter a valid amount received.');

      return;

    }

    if (amountReceived < amountDue) {

      alert(
        'The amount received is not sufficient.\n' +
        'Remaining balance: ' +
        this.formatCurrency(amountDue - amountReceived)
      );

      return;

    }

    if (!this.selectedCustomer) {

      alert('Customer information is missing.');

      return;

    }

    const receiptItems: ReceiptItem[] =
      this.cashierItems.map(item => ({
        itemName: item.itemName,
        barcode: item.barcode,
        quantity: item.dispenseQty,
        unitPrice: item.price,
        subtotal: item.subtotal
      }));

    const payload = {
      billing: this.currentBillingId,
      amount_received: amountReceived,
      payment_method: this.paymentMethod,
      reference_number: this.referenceNumber
    };

    this.saving = true;

    this.markForUpdate();

    try {

      const payment = await firstValueFrom(
        this.api.post<PaymentApi>(
          this.endpoints.payments,
          payload
        )
      );

      let receiptResponse: ReceiptApi[] | ApiList<ReceiptApi>;

      try {

        receiptResponse = await firstValueFrom(
          this.api.get<ReceiptApi[] | ApiList<ReceiptApi>>(
            `${this.endpoints.receipts}?payment=${payment.id}`
          )
        );

      } catch {

        alert(
          'Payment succeeded, but receipt details could not be loaded. ' +
          'Payment Number: ' + payment.payment_number
        );

        this.closePaymentModal();

        return;

      }

      const receipts = this.getRecords(receiptResponse);

      const receipt = receipts[0];

      if (!receipt) {

        alert(
          'Payment succeeded, but the receipt was not returned by the API.'
        );

        this.closePaymentModal();

        return;

      }

      this.paymentReceipt = {
        receiptNumber: receipt.receipt_number,
        date: new Date(receipt.issued_at).toLocaleString('en-GB'),
        customerName: receipt.customer_name,
        patientNumber: this.selectedCustomer.patientNumber,
        billingType: this.billingType,
        sponsor: this.sponsorType,
        items: receiptItems,
        totalAmount: this.toNumber(receipt.amount_due),
        amountReceived: this.toNumber(payment.amount_received),
        change: this.toNumber(payment.change)
      };

      this.currentBillingStatus = 'Completed';

      this.closePaymentModal();

      this.showReceiptModal = true;

      alert('Payment completed successfully.');

    } catch (error) {

      alert(this.getErrorMessage(error));

    } finally {

      this.saving = false;

      this.markForUpdate();

    }

  }

  // =========================================================
  // RECEIPT
  // =========================================================

  closeReceiptModal(): void {

    this.showReceiptModal = false;

    this.paymentReceipt = null;

    this.markForUpdate();

  }

  printReceipt(): void {

    if (!this.paymentReceipt) {

      alert('Receipt information is not available.');

      return;

    }

    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }

  }

  // =========================================================
  // SIDE PANELS
  // =========================================================

  showRemovedItemsPanel(): void {

    this.showRemovedItems = !this.showRemovedItems;

    this.showMedicationHistory = false;

    this.removedItemsPage = 1;

    this.markForUpdate();

  }

  showMedicationHistoryPanel(): void {

    this.showMedicationHistory = !this.showMedicationHistory;

    this.showRemovedItems = false;

    this.historyPage = 1;

    this.markForUpdate();

  }

  // =========================================================
  // UTILITIES
  // =========================================================

  formatCurrency(value: number): string {

    return new Intl.NumberFormat('en-TZ', {
      style: 'currency',
      currency: 'TZS',
      maximumFractionDigits: 0
    }).format(value);

  }

  trackByCustomer(
    index: number,
    customer: Customer
  ): number {

    return customer.id;

  }

  trackByBillingItem(
    index: number,
    item: BillingItem
  ): number {

    return item.id;

  }

  trackByPharmacyItem(
    index: number,
    item: PharmacyItem
  ): number {

    return item.id;

  }

}