import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

type BillingTab =
  | 'Free Item'
  | 'Not Approved'
  | 'Not Dispensed'
  | 'Sent to Cashier'
  | 'Partially Dispensed';

type SubModule = 'customers' | 'billing' | 'add-customer';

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

@Component({
  selector: 'app-pos-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './customers.html',
  styleUrl: './customers.css'
})
export class Customers {

  activeSubModule: SubModule = 'customers';

  // =========================================================
  // PAGINATION SETTINGS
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
  // CUSTOMERS DATA
  // =========================================================

  customers: Customer[] = [
    {
      id: 1,
      name: 'John Michael',
      patientNumber: 'OPD-2026-001',
      age: 34,
      gender: 'Male',
      phone: '0712345678',
      sponsor: 'CASH',
      billingType: 'Outpatient Cash'
    },
    {
      id: 2,
      name: 'Mary Joseph',
      patientNumber: 'OPD-2026-002',
      age: 28,
      gender: 'Female',
      phone: '0756789123',
      sponsor: 'CASH',
      billingType: 'Outpatient Cash'
    },
    {
      id: 3,
      name: 'Peter William',
      patientNumber: 'OPD-2026-003',
      age: 45,
      gender: 'Male',
      phone: '0623456789',
      sponsor: 'CASH',
      billingType: 'Outpatient Cash'
    },
    {
      id: 4,
      name: 'Anna Emmanuel',
      patientNumber: 'OPD-2026-004',
      age: 31,
      gender: 'Female',
      phone: '0789123456',
      sponsor: 'CASH',
      billingType: 'Outpatient Cash'
    }
  ];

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
  // PANELS AND MODALS
  // =========================================================

  showRemovedItems = false;

  showMedicationHistory = false;

  showAddItemModal = false;

  showPaymentModal = false;

  paymentReceived = 0;

  // RECEIPT
  showReceiptModal = false;

  paymentReceipt: PaymentReceipt | null = null;

  // =========================================================
  // PHARMACY MODAL FILTERS
  // =========================================================

  transactionType = 'Cash';

  modalSponsorType = 'CASH';

  selectedCategory = '';

  selectedLocation = '';

  itemSearch = '';

  // =========================================================
  // PHARMACY ITEMS
  // =========================================================

  pharmacyItems: PharmacyItem[] = [
    {
      id: 1,
      name: 'Paracetamol 500mg',
      barcode: 'MED-0001',
      category: 'Tablet',
      location: 'GENERAL DISPENSING',
      price: 500,
      stock: 250,
      quantity: 1
    },
    {
      id: 2,
      name: 'Amoxicillin 500mg',
      barcode: 'MED-0002',
      category: 'Capsule',
      location: 'GENERAL DISPENSING',
      price: 1200,
      stock: 180,
      quantity: 1
    },
    {
      id: 3,
      name: 'Cetirizine 10mg',
      barcode: 'MED-0003',
      category: 'Tablet',
      location: 'GENERAL DISPENSING',
      price: 800,
      stock: 120,
      quantity: 1
    },
    {
      id: 4,
      name: 'ORS Sachet',
      barcode: 'MED-0004',
      category: 'Sachet',
      location: 'GENERAL DISPENSING',
      price: 700,
      stock: 90,
      quantity: 1
    },
    {
      id: 5,
      name: 'Vitamin C 500mg',
      barcode: 'MED-0005',
      category: 'Tablet',
      location: 'EYE PHARMACY',
      price: 600,
      stock: 150,
      quantity: 1
    },
    {
      id: 6,
      name: 'Eye Drops',
      barcode: 'MED-0006',
      category: 'Eye Drops',
      location: 'EYE PHARMACY',
      price: 3500,
      stock: 60,
      quantity: 1
    }
  ];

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
  // GENERIC PAGINATION HELPERS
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
  }

  // =========================================================
  // CUSTOMER FUNCTIONS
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
  }

  saveNewCustomer(): void {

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

    const nextId = this.customers.length
      ? Math.max(
          ...this.customers.map(customer => customer.id)
        ) + 1
      : 1;

    const customer: Customer = {

      id: nextId,

      name,

      patientNumber: this.generatePatientNumber(nextId),

      age: Number(this.newCustomer.age || 0),

      gender: this.newCustomer.gender,

      phone: this.newCustomer.phone.trim(),

      sponsor: this.newCustomer.sponsor,

      billingType: this.newCustomer.billingType
    };

    this.customers.unshift(customer);

    this.customerSearch = '';

    this.customerPage = 1;

    this.newCustomer = this.createEmptyCustomer();

    this.activeSubModule = 'customers';

    alert('Customer added successfully.');
  }

  private generatePatientNumber(id: number): string {

    return `OPD-${new Date().getFullYear()}-${String(id).padStart(3, '0')}`;
  }

  cancelAddCustomer(): void {

    this.newCustomer = this.createEmptyCustomer();

    this.activeSubModule = 'customers';
  }

  openCustomer(customer: Customer): void {

    this.selectedCustomer = customer;

    this.activeSubModule = 'billing';

    this.billingType = customer.billingType;

    this.sponsorType = customer.sponsor;

    this.activeBillingTab = 'Not Approved';

    this.billingPage = 1;

    this.showRemovedItems = false;

    this.showMedicationHistory = false;

    this.showAddItemModal = false;

    this.closePaymentModal();
    this.closeReceiptModal();
  }

  backToCustomers(): void {

    this.activeSubModule = 'customers';

    this.selectedCustomer = null;

    this.showAddItemModal = false;

    this.closePaymentModal();
    this.closeReceiptModal();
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
      Number(this.paymentReceived || 0) - this.paymentAmountDue
    );
  }

  get paymentBalance(): number {

    return Math.max(
      0,
      this.paymentAmountDue - Number(this.paymentReceived || 0)
    );
  }

  // =========================================================
  // BILLING TABS
  // =========================================================

  setBillingTab(tab: BillingTab): void {

    this.activeBillingTab = tab;

    this.billingPage = 1;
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
  // PHARMACY ITEM MODAL
  // =========================================================

  openAddItem(): void {

    this.transactionType = 'Cash';

    this.modalSponsorType = this.sponsorType;

    this.selectedCategory = '';

    this.selectedLocation = '';

    this.itemSearch = '';

    this.pharmacyPage = 1;

    this.pharmacyItems.forEach(
      item => item.quantity = 1
    );

    this.showAddItemModal = true;
  }

  closeAddItem(): void {

    this.showAddItemModal = false;
  }

  increaseItemQuantity(item: PharmacyItem): void {

    if (item.quantity < item.stock) {
      item.quantity++;
    }
  }

  decreaseItemQuantity(item: PharmacyItem): void {

    if (item.quantity > 1) {
      item.quantity--;
    }
  }

  addPharmacyItem(item: PharmacyItem): void {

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

    const existingItem = this.billingItems.find(
      current =>
        current.id === item.id &&
        current.status === 'Not Approved'
    );

    if (existingItem) {

      existingItem.dispenseQty += item.quantity;

      existingItem.remainingQty += item.quantity;

      existingItem.subtotal =
        existingItem.price * existingItem.dispenseQty;

      existingItem.doseQty =
        existingItem.dispenseQty;

      existingItem.balance =
        existingItem.remainingQty;

    } else {

      this.billingItems.push({

        id: item.id,

        itemName: item.name,

        barcode: item.barcode,

        dosage: '',

        diseaseCode: '',

        doseQty: item.quantity,

        dispenseQty: item.quantity,

        duration: '',

        previousQty: 0,

        remainingQty: item.quantity,

        balance: item.quantity,

        price: item.price,

        subtotal: item.price * item.quantity,

        dateSent: new Date().toLocaleDateString(),

        orderBy: 'Pharmacy',

        status: 'Not Approved'
      });
    }

    item.stock -= item.quantity;

    item.quantity = 1;

    this.billingPage = 1;
  }

  addAllSelectedItems(): void {

    const selectedItems = this.filteredPharmacyItems.filter(
      item => item.quantity > 0
    );

    if (!selectedItems.length) {
      alert('Please select at least one item.');
      return;
    }

    selectedItems.forEach(
      item => this.addPharmacyItem(item)
    );

    this.closeAddItem();
  }

  // =========================================================
  // BILLING ITEM ACTIONS
  // =========================================================

  removeBillingItem(item: BillingItem): void {

    const index = this.billingItems.findIndex(
      current => current === item
    );

    if (index === -1) {
      return;
    }

    this.removedItems.unshift({ ...item });

    this.removedItemsPage = 1;

    const pharmacyItem = this.pharmacyItems.find(
      medicine => medicine.id === item.id
    );

    if (pharmacyItem) {
      pharmacyItem.stock += item.dispenseQty;
    }

    this.billingItems.splice(index, 1);

    if (this.billingPage > this.billingPageCount) {
      this.billingPage = this.billingPageCount;
    }
  }

  restoreRemovedItem(item: BillingItem): void {

    this.billingItems.push({
      ...item,
      status: 'Not Approved'
    });

    const index = this.removedItems.indexOf(item);

    if (index >= 0) {
      this.removedItems.splice(index, 1);
    }

    if (
      this.removedItemsPage >
      this.removedItemsPageCount
    ) {
      this.removedItemsPage =
        this.removedItemsPageCount;
    }
  }

  approveItem(item: BillingItem): void {

    if (item.status !== 'Not Approved') {
      return;
    }

    item.status = 'Not Dispensed';

    this.activeBillingTab = 'Not Dispensed';

    this.billingPage = 1;
  }

  approveAllItems(): void {

    this.billingItems.forEach(item => {

      if (item.status === 'Not Approved') {
        item.status = 'Not Dispensed';
      }
    });

    this.activeBillingTab = 'Not Dispensed';

    this.billingPage = 1;
  }

  dispenseMedication(): void {

    const items = this.billingItems.filter(item =>
      item.status === 'Not Dispensed' ||
      item.status === 'Partially Dispensed'
    );

    if (!items.length) {
      alert('There are no approved items to dispense.');
      return;
    }

    items.forEach(item => {

      item.previousQty += item.dispenseQty;

      item.remainingQty = 0;

      item.balance = 0;

      item.status = 'Sent to Cashier';

      this.medicationHistory.push({ ...item });
    });

    this.activeBillingTab = 'Sent to Cashier';

    this.billingPage = 1;

    this.historyPage = 1;

    alert('Medication dispensed successfully.');
  }

  sendToCashier(): void {

    const items = this.billingItems.filter(item =>
      item.status === 'Not Dispensed' ||
      item.status === 'Partially Dispensed'
    );

    if (!items.length) {
      alert('No approved items available to send to cashier.');
      return;
    }

    items.forEach(
      item => item.status = 'Sent to Cashier'
    );

    this.activeBillingTab = 'Sent to Cashier';

    this.billingPage = 1;

    alert('Items sent to cashier successfully.');
  }

  // =========================================================
  // MAKE PAYMENT - OPEN POPUP
  // =========================================================

  makePayment(): void {

    this.openPaymentModal();
  }

  openPaymentModal(): void {

    if (!this.selectedCustomer) {
      alert('Please select a customer first.');
      return;
    }

    if (this.cashierItems.length === 0) {
      alert('There are no items sent to cashier for payment.');
      return;
    }

    this.paymentReceived = 0;

    this.showPaymentModal = true;
  }

  closePaymentModal(): void {

    this.showPaymentModal = false;

    this.paymentReceived = 0;
  }

  // =========================================================
  // GENERATE UNIQUE RECEIPT NUMBER
  // =========================================================

  private generateReceiptNumber(): string {

    const now = new Date();

    const year = now.getFullYear();

    const timestamp = now.getTime();

    return `MED-${year}-${timestamp}`;
  }

  // =========================================================
  // CONFIRM CUSTOMER PAYMENT AND GENERATE RECEIPT
  // =========================================================

  confirmPayment(): void {

    const amountReceived = Number(this.paymentReceived || 0);

    const amountDue = this.paymentAmountDue;

    if (amountDue <= 0) {
      alert('There are no items available for payment.');
      return;
    }

    if (!Number.isFinite(amountReceived) || amountReceived <= 0) {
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

    const change = amountReceived - amountDue;

    // Save a snapshot of the items before changing their status.
    const receiptItems: ReceiptItem[] = this.cashierItems.map(item => ({
      itemName: item.itemName,
      barcode: item.barcode,
      quantity: item.dispenseQty,
      unitPrice: item.price,
      subtotal: item.subtotal
    }));

    // Create receipt data.
    this.paymentReceipt = {
      receiptNumber: this.generateReceiptNumber(),
      date: new Date().toLocaleString('en-GB'),
      customerName: this.selectedCustomer.name,
      patientNumber: this.selectedCustomer.patientNumber,
      billingType: this.billingType,
      sponsor: this.sponsorType,
      items: receiptItems,
      totalAmount: amountDue,
      amountReceived,
      change
    };

    // Update paid items using the original workflow.
    this.cashierItems.forEach(item => {
      item.status = 'Not Dispensed';
    });

    this.billingPage = 1;

    this.activeBillingTab = 'Not Dispensed';

    // Close payment popup and display receipt.
    this.closePaymentModal();

    this.showReceiptModal = true;
  }

  // =========================================================
  // RECEIPT ACTIONS
  // =========================================================

  closeReceiptModal(): void {

    this.showReceiptModal = false;

    this.paymentReceipt = null;
  }

  printReceipt(): void {

    if (!this.paymentReceipt) {
      alert('Receipt information is not available.');
      return;
    }

    window.print();
  }

  // =========================================================
  // SIDE PANELS
  // =========================================================

  showRemovedItemsPanel(): void {

    this.showRemovedItems = !this.showRemovedItems;

    this.showMedicationHistory = false;

    this.removedItemsPage = 1;
  }

  showMedicationHistoryPanel(): void {

    this.showMedicationHistory = !this.showMedicationHistory;

    this.showRemovedItems = false;

    this.historyPage = 1;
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