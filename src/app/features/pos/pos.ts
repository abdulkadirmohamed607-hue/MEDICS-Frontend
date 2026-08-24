import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

type MedicineStatus = 'Available' | 'Expired' | 'Out of Stock';
type TransactionType = 'Cash' | 'Credit';
type PaymentMethod = 'Manual Cash' | 'Control Number';

interface Medicine {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  price: number;
  expiryDate: string;
  status: MedicineStatus;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  createdAt: string;
}

interface TransactionItem {
  medicineId: number;
  code: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
}

interface Transaction {
  id: number;
  transactionNumber: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  transactionType: TransactionType;
  paymentMethod: PaymentMethod;
  items: TransactionItem[];
  total: number;
  date: string;
  status: 'Paid' | 'Credit' | 'Pending';
  controlNumber: string;
}

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './pos.html',
  styleUrl: './pos.css'
})
export class Pos {

  // =========================================================
  // ACTIVE SUBMODULE
  // =========================================================

  activeSubModule:
    | 'pharmacy'
    | 'customers'
    | 'transactions' = 'pharmacy';

  // =========================================================
  // SEARCH
  // =========================================================

  medicineSearch = '';

  customerSearch = '';

  // =========================================================
  // CUSTOMERS
  // =========================================================

  customers: Customer[] = [
    {
      id: 1,
      name: 'Asha Mohamed',
      phone: '0712345678',
      address: 'Tanga',
      createdAt: '2026-08-20'
    },
    {
      id: 2,
      name: 'John Peter',
      phone: '0756781234',
      address: 'Mkwabi',
      createdAt: '2026-08-21'
    },
    {
      id: 3,
      name: 'Fatuma Ali',
      phone: '0745123456',
      address: 'Ngamiani',
      createdAt: '2026-08-22'
    }
  ];

  selectedCustomerId: number | null = null;

  // =========================================================
  // ADD CUSTOMER
  // =========================================================

  showCustomerForm = false;

  customerForm = {
    name: '',
    phone: '',
    address: ''
  };

  // =========================================================
  // MEDICINES
  // =========================================================

  medicines: Medicine[] = [
    {
      id: 1,
      code: 'PCM-500',
      name: 'Paracetamol 500mg',
      category: 'Analgesics',
      unit: 'Box',
      stock: 120,
      price: 6000,
      expiryDate: '2027-08-20',
      status: 'Available'
    },
    {
      id: 2,
      code: 'AMX-500',
      name: 'Amoxicillin 500mg',
      category: 'Antibiotics',
      unit: 'Box',
      stock: 45,
      price: 10000,
      expiryDate: '2027-05-15',
      status: 'Available'
    },
    {
      id: 3,
      code: 'IBU-400',
      name: 'Ibuprofen 400mg',
      category: 'Analgesics',
      unit: 'Box',
      stock: 12,
      price: 7200,
      expiryDate: '2026-12-10',
      status: 'Available'
    },
    {
      id: 4,
      code: 'ORS-001',
      name: 'Oral Rehydration Salts',
      category: 'Other',
      unit: 'Piece',
      stock: 0,
      price: 650,
      expiryDate: '2027-10-01',
      status: 'Out of Stock'
    },
    {
      id: 5,
      code: 'CET-010',
      name: 'Cetirizine 10mg',
      category: 'Antihistamines',
      unit: 'Box',
      stock: 20,
      price: 4500,
      expiryDate: '2026-05-10',
      status: 'Expired'
    },
    {
      id: 6,
      code: 'VIT-C',
      name: 'Vitamin C',
      category: 'Vitamins',
      unit: 'Bottle',
      stock: 30,
      price: 8000,
      expiryDate: '2027-11-20',
      status: 'Available'
    },
    {
      id: 7,
      code: 'ART-020',
      name: 'Artemether Lumefantrine',
      category: 'Antimalarials',
      unit: 'Box',
      stock: 18,
      price: 9500,
      expiryDate: '2027-04-12',
      status: 'Available'
    }
  ];

  // =========================================================
  // CURRENT TRANSACTION
  // =========================================================

  cart: TransactionItem[] = [];

  transactionType: TransactionType = 'Cash';

  paymentMethod: PaymentMethod = 'Manual Cash';

  amountPaid = 0;

  // =========================================================
  // TRANSACTIONS
  // =========================================================

  transactions: Transaction[] = [];

  // =========================================================
  // CONSTRUCTOR
  // =========================================================

  constructor() {}

  // =========================================================
  // SUBMODULE NAVIGATION
  // =========================================================

  setSubModule(
    module:
      | 'pharmacy'
      | 'customers'
      | 'transactions'
  ): void {

    this.activeSubModule = module;

    if (module !== 'pharmacy') {
      this.cart = [];
      this.selectedCustomerId = null;
    }
  }

  // =========================================================
  // FILTERED MEDICINES
  // =========================================================

  get filteredMedicines(): Medicine[] {

    const search =
      this.medicineSearch
        .trim()
        .toLowerCase();

    if (!search) {
      return this.medicines;
    }

    return this.medicines.filter(
      medicine =>
        medicine.name.toLowerCase().includes(search) ||
        medicine.code.toLowerCase().includes(search) ||
        medicine.category.toLowerCase().includes(search)
    );
  }

  // =========================================================
  // FILTERED CUSTOMERS
  // =========================================================

  get filteredCustomers(): Customer[] {

    const search =
      this.customerSearch
        .trim()
        .toLowerCase();

    if (!search) {
      return this.customers;
    }

    return this.customers.filter(
      customer =>
        customer.name.toLowerCase().includes(search) ||
        customer.phone.toLowerCase().includes(search)
    );
  }

  // =========================================================
  // SELECT CUSTOMER
  // =========================================================

  selectCustomer(
    customer: Customer
  ): void {

    this.selectedCustomerId = customer.id;

    this.cart = [];

    this.transactionType = 'Cash';

    this.paymentMethod = 'Manual Cash';

    this.amountPaid = 0;
  }

  // =========================================================
  // SELECTED CUSTOMER
  // =========================================================

  get selectedCustomer(): Customer | null {

    if (this.selectedCustomerId === null) {
      return null;
    }

    return (
      this.customers.find(
        customer =>
          customer.id === this.selectedCustomerId
      ) || null
    );
  }

  // =========================================================
  // ADD CUSTOMER FORM
  // =========================================================

  openCustomerForm(): void {

    this.customerForm = {
      name: '',
      phone: '',
      address: ''
    };

    this.showCustomerForm = true;
  }

  closeCustomerForm(): void {

    this.showCustomerForm = false;
  }

  // =========================================================
  // SAVE CUSTOMER
  // =========================================================

  saveCustomer(): void {

    const name =
      this.customerForm.name.trim();

    const phone =
      this.customerForm.phone.trim();

    const address =
      this.customerForm.address.trim();

    if (!name || !phone) {

      alert(
        'Customer name and phone number are required.'
      );

      return;
    }

    const customer: Customer = {

      id: Date.now(),

      name,

      phone,

      address,

      createdAt:
        new Date()
          .toISOString()
          .split('T')[0]
    };

    this.customers.unshift(customer);

    this.selectedCustomerId = customer.id;

    this.showCustomerForm = false;

    this.activeSubModule = 'pharmacy';
  }

  // =========================================================
  // ADD MEDICINE TO TRANSACTION
  // =========================================================

  addMedicine(
    medicine: Medicine
  ): void {

    if (!this.selectedCustomer) {

      alert(
        'Please select a customer first.'
      );

      return;
    }

    if (medicine.status === 'Expired') {

      alert(
        `${medicine.name} is expired and cannot be dispensed.`
      );

      return;
    }

    if (medicine.status === 'Out of Stock') {

      alert(
        `${medicine.name} is out of stock.`
      );

      return;
    }

    const existing =
      this.cart.find(
        item =>
          item.medicineId === medicine.id
      );

    if (existing) {

      if (
        existing.quantity >=
        medicine.stock
      ) {

        alert(
          'You cannot exceed the available stock.'
        );

        return;
      }

      existing.quantity++;

      return;
    }

    this.cart.push({

      medicineId: medicine.id,

      code: medicine.code,

      name: medicine.name,

      unit: medicine.unit,

      price: medicine.price,

      quantity: 1
    });
  }

  // =========================================================
  // INCREASE QUANTITY
  // =========================================================

  increaseQuantity(
    item: TransactionItem
  ): void {

    const medicine =
      this.medicines.find(
        medicine =>
          medicine.id === item.medicineId
      );

    if (!medicine) {
      return;
    }

    if (
      item.quantity >=
      medicine.stock
    ) {

      alert(
        `Only ${medicine.stock} ${medicine.unit}(s) available.`
      );

      return;
    }

    item.quantity++;
  }

  // =========================================================
  // DECREASE QUANTITY
  // =========================================================

  decreaseQuantity(
    item: TransactionItem
  ): void {

    if (item.quantity > 1) {

      item.quantity--;

    } else {

      this.removeItem(
        item.medicineId
      );
    }
  }

  // =========================================================
  // REMOVE ITEM
  // =========================================================

  removeItem(
    medicineId: number
  ): void {

    this.cart =
      this.cart.filter(
        item =>
          item.medicineId !== medicineId
      );
  }

  // =========================================================
  // CLEAR TRANSACTION
  // =========================================================

  clearTransaction(): void {

    if (this.cart.length === 0) {
      return;
    }

    const confirmed =
      confirm(
        'Are you sure you want to clear this transaction?'
      );

    if (!confirmed) {
      return;
    }

    this.cart = [];

    this.amountPaid = 0;
  }

  // =========================================================
  // ITEM SUBTOTAL
  // =========================================================

  getItemSubtotal(
    item: TransactionItem
  ): number {

    return (
      item.price *
      item.quantity
    );
  }

  // =========================================================
  // TOTAL ITEMS
  // =========================================================

  get totalItems(): number {

    return this.cart.reduce(
      (
        total,
        item
      ) =>
        total + item.quantity,
      0
    );
  }

  // =========================================================
  // SUBTOTAL
  // =========================================================

  get subtotal(): number {

    return this.cart.reduce(
      (
        total,
        item
      ) =>
        total +
        this.getItemSubtotal(item),
      0
    );
  }

  // =========================================================
  // TOTAL
  // =========================================================

  get total(): number {

    return this.subtotal;
  }

  // =========================================================
  // CHANGE
  // =========================================================

  get change(): number {

    if (
      this.amountPaid <= 0
    ) {
      return 0;
    }

    return Math.max(
      0,
      this.amountPaid -
      this.total
    );
  }

  // =========================================================
  // REMAINING PAYMENT
  // =========================================================

  get remainingPayment(): number {

    return Math.max(
      0,
      this.total -
      this.amountPaid
    );
  }

  // =========================================================
  // CAN COMPLETE SALE
  // =========================================================

  get canCompleteSale(): boolean {

    if (!this.selectedCustomer) {
      return false;
    }

    if (this.cart.length === 0) {
      return false;
    }

    // Credit does not require immediate cash payment
    if (
      this.transactionType ===
      'Credit'
    ) {
      return true;
    }

    return (
      this.amountPaid >=
      this.total
    );
  }

  // =========================================================
  // PAYMENT METHOD
  // =========================================================

  setPaymentMethod(
    method: PaymentMethod
  ): void {

    this.paymentMethod = method;

    if (
      method === 'Control Number'
    ) {

      this.amountPaid = 0;
    }
  }

  // =========================================================
  // PAY EXACT
  // =========================================================

  payExact(): void {

    this.amountPaid =
      this.total;
  }

  // =========================================================
  // SET PAYMENT AMOUNT
  // =========================================================

  setPaymentAmount(
    amount: number
  ): void {

    this.amountPaid = amount;
  }

  // =========================================================
  // GENERATE CONTROL NUMBER
  // =========================================================

  generateControlNumber(): string {

    const random =
      Math.floor(
        1000000000 +
        Math.random() *
        9000000000
      );

    return String(random);
  }

  // =========================================================
  // COMPLETE SALE
  // =========================================================

  completeSale(): void {

    if (!this.canCompleteSale) {

      alert(
        'Please complete all required transaction details.'
      );

      return;
    }

    if (!this.selectedCustomer) {
      return;
    }

    let controlNumber = '';

    let status:
      | 'Paid'
      | 'Credit'
      | 'Pending' =
      'Paid';

    if (
      this.transactionType ===
      'Credit'
    ) {

      status = 'Credit';

    } else if (
      this.paymentMethod ===
      'Control Number'
    ) {

      controlNumber =
        this.generateControlNumber();

      status = 'Pending';

    } else {

      status = 'Paid';
    }

    // =======================================================
    // REDUCE STOCK
    // =======================================================

    this.cart.forEach(
      item => {

        const medicine =
          this.medicines.find(
            medicine =>
              medicine.id ===
              item.medicineId
          );

        if (!medicine) {
          return;
        }

        medicine.stock =
          Math.max(
            0,
            medicine.stock -
            item.quantity
          );

        if (
          medicine.stock === 0
        ) {

          medicine.status =
            'Out of Stock';
        }
      }
    );

    // =======================================================
    // CREATE TRANSACTION
    // =======================================================

    const transaction: Transaction = {

      id: Date.now(),

      transactionNumber:
        `TXN-${new Date().getFullYear()}-${String(
          this.transactions.length + 1
        ).padStart(4, '0')}`,

      customerId:
        this.selectedCustomer.id,

      customerName:
        this.selectedCustomer.name,

      customerPhone:
        this.selectedCustomer.phone,

      transactionType:
        this.transactionType,

      paymentMethod:
        this.paymentMethod,

      items:
        this.cart.map(
          item => ({
            ...item
          })
        ),

      total:
        this.total,

      date:
        new Date()
          .toISOString()
          .slice(0, 16)
          .replace('T', ' '),

      status,

      controlNumber
    };

    this.transactions.unshift(
      transaction
    );

    // =======================================================
    // SHOW RESULT
    // =======================================================

    if (
      controlNumber
    ) {

      alert(
        `Transaction created successfully.\n\nControl Number: ${controlNumber}`
      );

    } else {

      alert(
        'Transaction completed successfully.'
      );
    }

    this.cart = [];

    this.amountPaid = 0;

    this.transactionType = 'Cash';

    this.paymentMethod = 'Manual Cash';

    this.activeSubModule =
      'transactions';
  }

  // =========================================================
  // GET CUSTOMER TRANSACTIONS
  // =========================================================

  getCustomerTransactions(
    customerId: number
  ): Transaction[] {

    return this.transactions.filter(
      transaction =>
        transaction.customerId ===
        customerId
    );
  }

  // =========================================================
  // MEDICINE STATUS CLASS
  // =========================================================

  getMedicineStatusClass(
    status: MedicineStatus
  ): string {

    switch (status) {

      case 'Available':
        return 'medicine-available';

      case 'Expired':
        return 'medicine-expired';

      case 'Out of Stock':
        return 'medicine-out';

      default:
        return '';
    }
  }

  // =========================================================
  // PAYMENT CLASS
  // =========================================================

  getPaymentClass(
    method: PaymentMethod
  ): string {

    if (
      method ===
      'Manual Cash'
    ) {

      return 'payment-cash';
    }

    return 'payment-control';
  }

  // =========================================================
  // TRANSACTION STATUS CLASS
  // =========================================================

  getTransactionStatusClass(
    status: string
  ): string {

    switch (status) {

      case 'Paid':
        return 'transaction-paid';

      case 'Credit':
        return 'transaction-credit';

      case 'Pending':
        return 'transaction-pending';

      default:
        return '';
    }
  }

  // =========================================================
  // FORMAT CURRENCY
  // =========================================================

  formatCurrency(
    value: number
  ): string {

    return new Intl.NumberFormat(
      'en-TZ',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }
    ).format(value);
  }

  // =========================================================
  // FORMAT NUMBER
  // =========================================================

  formatNumber(
    value: number
  ): string {

    return new Intl.NumberFormat(
      'en-TZ'
    ).format(value);
  }

  // =========================================================
  // NEW SALE
  // =========================================================

  startNewSale(): void {

    this.selectedCustomerId = null;

    this.cart = [];

    this.amountPaid = 0;

    this.transactionType =
      'Cash';

    this.paymentMethod =
      'Manual Cash';

    this.activeSubModule =
      'pharmacy';
  }
}