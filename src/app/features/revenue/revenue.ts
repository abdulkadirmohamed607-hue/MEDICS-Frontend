
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface RevenueTransaction {
  id: number;
  receiptNo: string;
  date: string;
  time: string;
  customer: string;
  cashier: string;
  paymentMethod: 'Cash' | 'Card' | 'Mobile Money';
  amount: number;
  status: 'Completed' | 'Refunded';
}

@Component({
  selector: 'app-revenue',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './revenue.html',
  styleUrl: './revenue.css'
})
export class Revenue {

  /* =====================================================
     SEARCH & FILTERS
     ===================================================== */

  searchTerm = '';

  selectedPayment = 'All';

  selectedStatus = 'All';

  selectedPeriod = 'Today';


  /* =====================================================
     REVENUE TRANSACTIONS
     ===================================================== */

  transactions: RevenueTransaction[] = [
    {
      id: 1,
      receiptNo: 'INV-0001',
      date: '2026-08-25',
      time: '09:42',
      customer: 'Walk-in Customer',
      cashier: 'Admin',
      paymentMethod: 'Cash',
      amount: 45000,
      status: 'Completed'
    },
    {
      id: 2,
      receiptNo: 'INV-0002',
      date: '2026-08-25',
      time: '09:18',
      customer: 'Amina Mohamed',
      cashier: 'Cashier 01',
      paymentMethod: 'Mobile Money',
      amount: 28500,
      status: 'Completed'
    },
    {
      id: 3,
      receiptNo: 'INV-0003',
      date: '2026-08-25',
      time: '08:56',
      customer: 'Walk-in Customer',
      cashier: 'Cashier 01',
      paymentMethod: 'Card',
      amount: 72000,
      status: 'Completed'
    },
    {
      id: 4,
      receiptNo: 'INV-0004',
      date: '2026-08-24',
      time: '16:40',
      customer: 'Juma Hassan',
      cashier: 'Cashier 02',
      paymentMethod: 'Cash',
      amount: 18500,
      status: 'Completed'
    },
    {
      id: 5,
      receiptNo: 'INV-0005',
      date: '2026-08-24',
      time: '15:32',
      customer: 'Walk-in Customer',
      cashier: 'Cashier 01',
      paymentMethod: 'Mobile Money',
      amount: 42000,
      status: 'Completed'
    },
    {
      id: 6,
      receiptNo: 'INV-0006',
      date: '2026-08-24',
      time: '14:10',
      customer: 'Fatma Ali',
      cashier: 'Cashier 02',
      paymentMethod: 'Cash',
      amount: 33000,
      status: 'Refunded'
    },
    {
      id: 7,
      receiptNo: 'INV-0007',
      date: '2026-08-23',
      time: '12:25',
      customer: 'Walk-in Customer',
      cashier: 'Cashier 01',
      paymentMethod: 'Card',
      amount: 56000,
      status: 'Completed'
    },
    {
      id: 8,
      receiptNo: 'INV-0008',
      date: '2026-08-23',
      time: '10:15',
      customer: 'Hassan Said',
      cashier: 'Admin',
      paymentMethod: 'Mobile Money',
      amount: 27500,
      status: 'Completed'
    }
  ];


  /* =====================================================
     FILTERED TRANSACTIONS
     ===================================================== */

  get filteredTransactions(): RevenueTransaction[] {

    const search = this.searchTerm
      .trim()
      .toLowerCase();

    return this.transactions.filter(transaction => {

      const matchesSearch =
        !search ||
        transaction.receiptNo.toLowerCase().includes(search) ||
        transaction.customer.toLowerCase().includes(search) ||
        transaction.cashier.toLowerCase().includes(search) ||
        transaction.paymentMethod.toLowerCase().includes(search);

      const matchesPayment =
        this.selectedPayment === 'All' ||
        transaction.paymentMethod === this.selectedPayment;

      const matchesStatus =
        this.selectedStatus === 'All' ||
        transaction.status === this.selectedStatus;

      return (
        matchesSearch &&
        matchesPayment &&
        matchesStatus
      );

    });

  }


  /* =====================================================
     TOTAL REVENUE
     ===================================================== */

  get totalRevenue(): number {

    return this.transactions
      .filter(transaction => transaction.status === 'Completed')
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  /* =====================================================
     TODAY'S REVENUE
     ===================================================== */

  get todayRevenue(): number {

    return this.transactions
      .filter(transaction =>
        transaction.date === '2026-08-25' &&
        transaction.status === 'Completed'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  /* =====================================================
     MONTHLY REVENUE
     ===================================================== */

  get monthlyRevenue(): number {

    return this.transactions
      .filter(transaction =>
        transaction.date.startsWith('2026-08') &&
        transaction.status === 'Completed'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  /* =====================================================
     TOTAL TRANSACTIONS
     ===================================================== */

  get totalTransactions(): number {

    return this.transactions.filter(
      transaction => transaction.status === 'Completed'
    ).length;

  }


  /* =====================================================
     REFUNDS
     ===================================================== */

  get refundAmount(): number {

    return this.transactions
      .filter(transaction =>
        transaction.status === 'Refunded'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  /* =====================================================
     PAYMENT TOTALS
     ===================================================== */

  get cashRevenue(): number {

    return this.transactions
      .filter(transaction =>
        transaction.paymentMethod === 'Cash' &&
        transaction.status === 'Completed'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  get cardRevenue(): number {

    return this.transactions
      .filter(transaction =>
        transaction.paymentMethod === 'Card' &&
        transaction.status === 'Completed'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  get mobileRevenue(): number {

    return this.transactions
      .filter(transaction =>
        transaction.paymentMethod === 'Mobile Money' &&
        transaction.status === 'Completed'
      )
      .reduce(
        (total, transaction) => total + transaction.amount,
        0
      );

  }


  /* =====================================================
     TRANSACTION COUNT BY PAYMENT
     ===================================================== */

  get cashTransactions(): number {

    return this.transactions.filter(
      transaction =>
        transaction.paymentMethod === 'Cash' &&
        transaction.status === 'Completed'
    ).length;

  }


  get cardTransactions(): number {

    return this.transactions.filter(
      transaction =>
        transaction.paymentMethod === 'Card' &&
        transaction.status === 'Completed'
    ).length;

  }


  get mobileTransactions(): number {

    return this.transactions.filter(
      transaction =>
        transaction.paymentMethod === 'Mobile Money' &&
        transaction.status === 'Completed'
    ).length;

  }


  /* =====================================================
     STATUS CLASS
     ===================================================== */

  getStatusClass(
    status: RevenueTransaction['status']
  ): string {

    switch (status) {

      case 'Completed':
        return 'status-completed';

      case 'Refunded':
        return 'status-refunded';

      default:
        return '';

    }

  }


  /* =====================================================
     PAYMENT CLASS
     ===================================================== */

  getPaymentClass(
    payment: RevenueTransaction['paymentMethod']
  ): string {

    switch (payment) {

      case 'Cash':
        return 'payment-cash';

      case 'Card':
        return 'payment-card';

      case 'Mobile Money':
        return 'payment-mobile';

      default:
        return '';

    }

  }


  /* =====================================================
     FORMAT CURRENCY
     ===================================================== */

  formatCurrency(value: number): string {

    return new Intl.NumberFormat(
      'en-TZ',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }
    ).format(value);

  }


  /* =====================================================
     CLEAR FILTERS
     ===================================================== */

  clearFilters(): void {

    this.searchTerm = '';

    this.selectedPayment = 'All';

    this.selectedStatus = 'All';

    this.selectedPeriod = 'Today';

  }


  /* =====================================================
     REFRESH
     ===================================================== */

  refreshRevenue(): void {

    alert('Revenue data refreshed successfully.');

  }


  /* =====================================================
     EXPORT
     ===================================================== */

  exportRevenue(): void {

    alert(
      'Revenue report export will be connected to the backend.'
    );

  }


  /* =====================================================
     VIEW RECEIPT
     ===================================================== */

  viewReceipt(
    transaction: RevenueTransaction
  ): void {

    alert(
      `Receipt: ${transaction.receiptNo}\n` +
      `Customer: ${transaction.customer}\n` +
      `Amount: TZS ${this.formatCurrency(transaction.amount)}`
    );

  }

}