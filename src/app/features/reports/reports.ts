import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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

interface ReportMenu {
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TopbarComponent],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports {

  // =====================================================
  // REPORT MENU
  // =====================================================

  reportMenu: ReportMenu[] = [
    {
      title: 'Sales Report',
      description: 'View sales transactions',
      icon: 'bi bi-cart-check'
    },
    {
      title: 'Revenue Report',
      description: 'Analyze pharmacy revenue',
      icon: 'bi bi-cash-stack'
    },
    {
      title: 'Inventory Report',
      description: 'Monitor current stock',
      icon: 'bi bi-box-seam'
    },
    {
      title: 'Stock Taking Report',
      description: 'View stock count results',
      icon: 'bi bi-clipboard-check'
    }
  ];

  selectedReport = 'Sales Report';

  selectReport(report: string): void {
    this.selectedReport = report;
    this.searchTerm = '';
  }

  get activeReportDescription(): string {
    const report = this.reportMenu.find(
      item => item.title === this.selectedReport
    );

    return report?.description ?? 'View pharmacy reports';
  }

  // =====================================================
  // FILTERS
  // =====================================================

  searchTerm = '';
  selectedPeriod = 'Today';
  startDate = '';
  endDate = '';

  reportTypes = [
    'Sales Report',
    'Revenue Report',
    'Inventory Report',
    'Stock Taking Report'
  ];

  // =====================================================
  // SUMMARY CARDS
  // =====================================================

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

  // =====================================================
  // SALES DATA
  // =====================================================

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

  // =====================================================
  // FILTERED SALES
  // =====================================================

  get filteredSalesReports(): SalesReport[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.salesReports.filter(report => {
      if (!search) {
        return true;
      }

      return (
        report.invoice.toLowerCase().includes(search) ||
        report.customer.toLowerCase().includes(search) ||
        report.payment.toLowerCase().includes(search) ||
        report.status.toLowerCase().includes(search) ||
        report.date.toLowerCase().includes(search)
      );
    });
  }

  // =====================================================
  // SALES STATISTICS
  // =====================================================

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
      .reduce((total, report) => total + report.total, 0);
  }

  // =====================================================
  // FORMATTERS
  // =====================================================

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-TZ', {
      style: 'currency',
      currency: 'TZS',
      maximumFractionDigits: 0
    }).format(value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('en-US').format(value);
  }

  getStatusClass(status: SalesReport['status']): string {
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

  getPaymentClass(payment: SalesReport['payment']): string {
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

  // =====================================================
  // CLEAR FILTERS
  // =====================================================

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedPeriod = 'Today';
    this.startDate = '';
    this.endDate = '';
  }

  setPeriod(period: string): void {
    this.selectedPeriod = period;
  }

  // =====================================================
  // GENERATE REPORT
  // =====================================================

  generateReport(): void {
    if (this.selectedReport === 'Sales Report') {
      alert(
        `Sales report generated successfully.\n\n` +
        `Period: ${this.selectedPeriod}\n` +
        `Transactions: ${this.filteredSalesReports.length}`
      );

      return;
    }

    alert(
      `${this.selectedReport}\n\n` +
      `This report is waiting for backend data integration.`
    );
  }

  // =====================================================
  // FILE NAME
  // =====================================================

  private getReportFileName(): string {
    return this.selectedReport
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // =====================================================
  // CHECK REPORT DATA
  // =====================================================

  private canExportCurrentReport(): boolean {
    if (this.selectedReport !== 'Sales Report') {
      alert(
        `${this.selectedReport} cannot be exported yet.\n\n` +
        `Backend data integration is still pending.`
      );

      return false;
    }

    if (this.filteredSalesReports.length === 0) {
      alert('There are no sales records to export.');

      return false;
    }

    return true;
  }

  // =====================================================
  // EXPORT EXCEL
  // =====================================================

  exportReport(): void {
    if (!this.canExportCurrentReport()) {
      return;
    }

    const rows = this.filteredSalesReports.map(report => ({
      Date: report.date,
      Invoice: report.invoice,
      Customer: report.customer,
      Items: report.items,
      Total: report.total,
      Payment: report.payment,
      Status: report.status
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 16 },
      { wch: 25 },
      { wch: 10 },
      { wch: 16 },
      { wch: 18 },
      { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      'Sales Report'
    );

    XLSX.writeFile(
      workbook,
      `${this.getReportFileName()}.xlsx`
    );
  }

  // =====================================================
  // DOWNLOAD PDF
  // =====================================================

  downloadPdf(): void {
    if (!this.canExportCurrentReport()) {
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    doc.setFontSize(18);
    doc.setTextColor(18, 50, 99);

    doc.text('MEDICS Pharmacy Management System', 14, 17);

    doc.setFontSize(13);
    doc.setTextColor(50, 60, 75);

    doc.text('Sales Report', 14, 27);

    doc.setFontSize(9);
    doc.setTextColor(100, 110, 125);

    doc.text(
      `Period: ${this.selectedPeriod}`,
      14,
      34
    );

    doc.text(
      `Generated: ${new Date().toLocaleDateString()}`,
      14,
      40
    );

    const tableRows = this.filteredSalesReports.map(report => [
      report.date,
      report.invoice,
      report.customer,
      String(report.items),
      this.formatCurrency(report.total),
      report.payment,
      report.status
    ]);

    autoTable(doc, {
      startY: 47,

      head: [[
        'Date',
        'Invoice',
        'Customer',
        'Items',
        'Total',
        'Payment',
        'Status'
      ]],

      body: tableRows,

      theme: 'grid',

      headStyles: {
        fillColor: [18, 50, 99],
        textColor: [255, 255, 255],
        fontSize: 9
      },

      bodyStyles: {
        fontSize: 8,
        textColor: [55, 65, 80]
      },

      alternateRowStyles: {
        fillColor: [245, 248, 252]
      },

      margin: {
        left: 14,
        right: 14
      }
    });

    doc.save(`${this.getReportFileName()}.pdf`);
  }

  // =====================================================
  // PRINT CURRENT REPORT
  // =====================================================

  printReport(): void {
    window.print();
  }
}