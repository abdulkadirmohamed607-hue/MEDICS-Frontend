import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface ReportSummary {
  title: string;
  value: string;
  description: string;
  icon: string;
  type: 'blue' | 'green' | 'orange' | 'purple';
}

interface SalesReport {
  date: string;
  invoice: string;
  customer: string;
  items: number;
  total: number;
  payment: 'Cash' | 'Card' | 'Mobile Money';
  status: 'Completed' | 'Pending' | 'Cancelled';
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports {

  /* =====================================================
     FILTERS
     ===================================================== */

  searchTerm = '';

  selectedReport = 'All Reports';

  selectedPeriod = 'Today';

  startDate = '';

  endDate = '';


  /* =====================================================
     REPORT SUMMARIES
     ===================================================== */

  reportSummaries: ReportSummary[] = [

    {
      title: 'Total Sales',
      value: 'TZS 2,845,000',
      description: 'Sales generated',
      icon: 'bi bi-cart-check',
      type: 'blue'
    },

    {
      title: 'Revenue',
      value: 'TZS 2,610,000',
      description: 'Net revenue',
      icon: 'bi bi-cash-stack',
      type: 'green'
    },

    {
      title: 'Stock Value',
      value: 'TZS 8,450,000',
      description: 'Current inventory value',
      icon: 'bi bi-box-seam',
      type: 'orange'
    },

    {
      title: 'Transactions',
      value: '184',
      description: 'Total transactions',
      icon: 'bi bi-receipt',
      type: 'purple'
    }

  ];


  /* =====================================================
     SALES DATA
     ===================================================== */

  salesReports: SalesReport[] = [

    {
      date: '2026-08-25',
      invoice: 'INV-1001',
      customer: 'Walk-in Customer',
      items: 4,
      total: 45000,
      payment: 'Cash',
      status: 'Completed'
    },

    {
      date: '2026-08-25',
      invoice: 'INV-1002',
      customer: 'Asha Mohamed',
      items: 6,
      total: 78000,
      payment: 'Mobile Money',
      status: 'Completed'
    },

    {
      date: '2026-08-25',
      invoice: 'INV-1003',
      customer: 'Mohamed Ali',
      items: 3,
      total: 32500,
      payment: 'Card',
      status: 'Completed'
    },

    {
      date: '2026-08-24',
      invoice: 'INV-1004',
      customer: 'Walk-in Customer',
      items: 8,
      total: 125000,
      payment: 'Cash',
      status: 'Completed'
    },

    {
      date: '2026-08-24',
      invoice: 'INV-1005',
      customer: 'Fatuma Said',
      items: 5,
      total: 68000,
      payment: 'Mobile Money',
      status: 'Pending'
    },

    {
      date: '2026-08-23',
      invoice: 'INV-1006',
      customer: 'John Peter',
      items: 2,
      total: 21000,
      payment: 'Cash',
      status: 'Completed'
    }

  ];


  /* =====================================================
     REPORT TYPES
     ===================================================== */

  reportTypes: string[] = [

    'All Reports',
    'Sales Report',
    'Revenue Report',
    'Inventory Report',
    'Receiving Report',
    'Stock Taking Report'
  ];


  /* =====================================================
     FILTERED SALES
     ===================================================== */

  get filteredSalesReports(): SalesReport[] {

    const search = this.searchTerm
      .trim()
      .toLowerCase();

    return this.salesReports.filter(report => {

      if (!search) {
        return true;
      }

      return (
        report.invoice.toLowerCase().includes(search) ||
        report.customer.toLowerCase().includes(search) ||
        report.payment.toLowerCase().includes(search) ||
        report.status.toLowerCase().includes(search)
      );

    });

  }


  /* =====================================================
     SUMMARY CALCULATIONS
     ===================================================== */

  get totalTransactions(): number {

    return this.salesReports.length;

  }


  get completedTransactions(): number {

    return this.salesReports.filter(
      report => report.status === 'Completed'
    ).length;

  }


  get pendingTransactions(): number {

    return this.salesReports.filter(
      report => report.status === 'Pending'
    ).length;

  }


  get totalSales(): number {

    return this.salesReports
      .filter(report => report.status === 'Completed')
      .reduce(
        (total, report) => total + report.total,
        0
      );

  }


  /* =====================================================
     FORMAT CURRENCY
     ===================================================== */

  formatCurrency(value: number): string {

    return new Intl.NumberFormat(
      'en-TZ',
      {
        style: 'currency',
        currency: 'TZS',
        maximumFractionDigits: 0
      }
    ).format(value);

  }


  /* =====================================================
     FORMAT NUMBER
     ===================================================== */

  formatNumber(value: number): string {

    return new Intl.NumberFormat(
      'en-US'
    ).format(value);

  }


  /* =====================================================
     STATUS CLASS
     ===================================================== */

  getStatusClass(
    status: SalesReport['status']
  ): string {

    switch (status) {

      case 'Completed':
        return 'status-completed';

      case 'Pending':
        return 'status-pending';

      case 'Cancelled':
        return 'status-cancelled';

      default:
        return '';

    }

  }


  /* =====================================================
     PAYMENT CLASS
     ===================================================== */

  getPaymentClass(
    payment: SalesReport['payment']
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
     CLEAR FILTERS
     ===================================================== */

  clearFilters(): void {

    this.searchTerm = '';

    this.selectedReport = 'All Reports';

    this.selectedPeriod = 'Today';

    this.startDate = '';

    this.endDate = '';

  }


  /* =====================================================
     SET PERIOD
     ===================================================== */

  setPeriod(period: string): void {

    this.selectedPeriod = period;

  }


  /* =====================================================
     GENERATE REPORT
     ===================================================== */

  generateReport(): void {

    alert(
      `Report generated successfully.\n\n` +
      `Report: ${this.selectedReport}\n` +
      `Period: ${this.selectedPeriod}`
    );

  }


  /* =====================================================
     EXPORT REPORT
     ===================================================== */

  exportReport(): void {

    alert(
      'Report export functionality is ready for backend integration.'
    );

  }


  /* =====================================================
     PRINT REPORT
     ===================================================== */

  printReport(): void {

    window.print();

  }

}