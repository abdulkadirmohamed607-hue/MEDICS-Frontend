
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
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { TopbarComponent } from '../../shared/components/topbar/topbar';

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// =====================================================
// TYPES
// =====================================================

type ReportType =
  | 'Sales Report'
  | 'Revenue Report'
  | 'Collection Report'
  | 'Inventory Report'
  | 'Stock Taking Report';

interface ReportMenu {
  title: ReportType;
  description: string;
  icon: string;
}

interface ApiPage<T> {
  count?: number;
  next: string | null;
  previous?: string | null;
  results: T[];
}

interface ApiPayment {
  id: number;
  billing?: number;
  billing_number?: string;
  customer_name?: string;
  payment_number?: string;
  amount_due: number | string;
  amount_received: number | string;
  balance: number | string;
  change?: number | string;
  payment_method: string;
  reference_number?: string;
  status: string;
  paid_by?: number;
  created_at: string;
}

interface ApiMedicine {
  id: number;
  code: string;
  name: string;
  category?: string;
  unit?: string;
  quantity: number;
  reorder_level: number;
  cost_price: number | string;
  selling_price: number | string;
  expiry_date?: string | null;
  supplier?: string;
  classification?: string;
  status: string;
}

interface ApiStockTakingItem {
  id: number;
  medicine: number;
  medicine_name: string;
  medicine_code: string;
  category?: string;
  unit?: string;
  system_stock: number;
  physical_stock: number | null;
  variance: number | null;
  status: string;
  last_counted?: string | null;
}

interface ApiStockTakingSession {
  id: number;
  created_by_name?: string;
  status: string;
  created_at: string;
  completed_at?: string | null;
  items: ApiStockTakingItem[];
}

interface SalesRow {
  id: number;
  date: string;
  invoice: string;
  customer: string;
  amount: number;
  received: number;
  balance: number;
  payment: string;
  status: string;
}

interface CollectionRow {
  id: number;
  date: string;
  paymentNumber: string;
  receiptNumber: string;
  invoice: string;
  customer: string;
  method: string;
  reference: string;
  amount: number;
  status: string;
}

interface InventoryRow {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  stockValue: number;
  expiryDate: string;
  status: string;
}

interface StockTakingRow {
  id: number;
  sessionId: number;
  date: string;
  medicine: string;
  code: string;
  systemStock: number;
  physicalStock: number | null;
  variance: number | null;
  status: string;
  sessionStatus: string;
}

interface ReportSummary {
  title: string;
  value: string;
  description: string;
  icon: string;
  type: 'blue' | 'green' | 'orange' | 'purple';
}

// =====================================================
// COMPONENT
// =====================================================

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TopbarComponent
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Reports implements OnInit {

  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl =
    environment.apiUrl.replace(/\/+$/, '');

  readonly Math = Math;

  private reportsLoaded = false;
  private reportsLoading = false;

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
      title: 'Collection Report',
      description: 'View actual money collected',
      icon: 'bi bi-wallet2'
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

  selectedReport: ReportType = 'Sales Report';

  // =====================================================
  // FILTERS
  // =====================================================

  searchTerm = '';
  selectedPeriod = 'Today';
  startDate = '';
  endDate = '';
  selectedPaymentMethod = 'All';

  // =====================================================
  // LOADING / ERRORS
  // =====================================================

  loading = false;
  errorMessage = '';
  lastUpdated = '';

  // =====================================================
  // DATABASE DATA
  // =====================================================

  payments: ApiPayment[] = [];
  medicines: ApiMedicine[] = [];
  stockSessions: ApiStockTakingSession[] = [];

  salesReports: SalesRow[] = [];
  collectionReports: CollectionRow[] = [];
  inventoryReports: InventoryRow[] = [];
  stockTakingReports: StockTakingRow[] = [];

  // =====================================================
  // SUMMARY VALUES
  // =====================================================

  reportSummaries: ReportSummary[] = [];

  totalCollected = 0;
  totalRefunded = 0;
  collectionTransactions = 0;
  totalSalesAmount = 0;
  totalOutstanding = 0;
  totalInventoryValue = 0;
  totalMedicineUnits = 0;
  lowStockCount = 0;
  outOfStockCount = 0;
  expiredMedicineCount = 0;
  stockTakingCount = 0;
  stockVarianceCount = 0;

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  async ngOnInit(): Promise<void> {

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.setDateRange('Today');

    await this.loadAllReports();
  }

  // =====================================================
  // API PAGINATION
  // =====================================================

  private async getAllPages<T>(
    endpoint: string
  ): Promise<T[]> {

    let url: string | null =
      `${this.apiUrl}/${endpoint.replace(/^\/+/, '')}`;

    const records: T[] = [];

    let pageCount = 0;

    while (url && pageCount < 500) {

      const currentUrl: string = url;

      const response: ApiPage<T> | T[] =
        await firstValueFrom(
          this.http.get<ApiPage<T> | T[]>(currentUrl)
        );

      if (Array.isArray(response)) {

        records.push(...response);

        break;
      }

      records.push(...(response.results ?? []));

      url = response.next ?? null;

      pageCount++;
    }

    return records;
  }

  // =====================================================
  // LOAD DATABASE DATA
  // =====================================================

  async loadAllReports(force = false): Promise<void> {

    if (this.reportsLoading) {
      return;
    }

    if (this.reportsLoaded && !force) {
      return;
    }

    this.reportsLoading = true;
    this.loading = true;
    this.errorMessage = '';

    this.cdr.markForCheck();

    try {

      const [
        payments,
        medicines,
        sessions
      ] = await Promise.all([

        this.getAllPages<ApiPayment>(
          'pos/payments/'
        ),

        this.getAllPages<ApiMedicine>(
          'storage/medicines/'
        ),

        this.getAllPages<ApiStockTakingSession>(
          'storage/stock-taking-sessions/'
        )

      ]);

      this.payments = payments;
      this.medicines = medicines;
      this.stockSessions = sessions;

      this.mapSales();
      this.mapCollections();
      this.mapInventory();
      this.mapStockTaking();

      this.calculateAllSummaries();

      this.lastUpdated = new Date().toLocaleString();

      this.reportsLoaded = true;

    } catch (error: unknown) {

      console.error('Reports loading error:', error);

      const err = error as {
        status?: number;
        error?: {
          detail?: string;
          message?: string;
        };
        message?: string;
      };

      if (err?.status === 401) {

        this.errorMessage =
          'Session expired. Please login again.';

      } else if (err?.status === 403) {

        this.errorMessage =
          'You do not have permission to view these reports.';

      } else {

        this.errorMessage =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Unable to load reports from the database.';
      }

    } finally {

      this.loading = false;
      this.reportsLoading = false;

      this.cdr.markForCheck();
    }
  }

  // =====================================================
  // MAP SALES
  // =====================================================

  private mapSales(): void {

    this.salesReports = this.payments.map(payment => ({

      id: payment.id,

      date: payment.created_at,

      invoice:
        payment.billing_number ||
        `BILL-${payment.billing ?? payment.id}`,

      customer:
        payment.customer_name ||
        'Walk-in Customer',

      amount: this.toNumber(payment.amount_due),

      received: this.toNumber(payment.amount_received),

      balance: this.toNumber(payment.balance),

      payment: payment.payment_method || 'Other',

      status: payment.status || 'Pending'

    }));
  }

  // =====================================================
  // MAP COLLECTIONS
  // =====================================================

  private mapCollections(): void {

    this.collectionReports = this.payments

      .filter(payment =>
        payment.status !== 'Pending'
      )

      .map(payment => ({

        id: payment.id,

        date: payment.created_at,

        paymentNumber:
          payment.payment_number ||
          `PAY-${payment.id}`,

        receiptNumber: '',

        invoice:
          payment.billing_number ||
          `BILL-${payment.billing ?? payment.id}`,

        customer:
          payment.customer_name ||
          'Walk-in Customer',

        method:
          payment.payment_method ||
          'Other',

        reference:
          payment.reference_number ||
          '-',

        amount:
          this.toNumber(payment.amount_received),

        status:
          payment.status || 'Pending'

      }));
  }

  // =====================================================
  // MAP INVENTORY
  // =====================================================

  private mapInventory(): void {

    this.inventoryReports = this.medicines.map(medicine => {

      const quantity =
        this.toNumber(medicine.quantity);

      const costPrice =
        this.toNumber(medicine.cost_price);

      const reorderLevel =
        this.toNumber(medicine.reorder_level);

      return {

        id: medicine.id,

        code: medicine.code,

        name: medicine.name,

        category:
          medicine.category || '-',

        unit:
          medicine.unit || 'Unit',

        quantity,

        reorderLevel,

        costPrice,

        sellingPrice:
          this.toNumber(medicine.selling_price),

        stockValue:
          quantity * costPrice,

        expiryDate:
          medicine.expiry_date || '',

        status:
          medicine.status ||
          this.getStockStatus(quantity, reorderLevel)

      };

    });
  }

  // =====================================================
  // MAP STOCK TAKING
  // =====================================================

  private mapStockTaking(): void {

    this.stockTakingReports = [];

    for (const session of this.stockSessions) {

      for (const item of session.items ?? []) {

        this.stockTakingReports.push({

          id: item.id,

          sessionId: session.id,

          date:
            item.last_counted ||
            session.completed_at ||
            session.created_at,

          medicine:
            item.medicine_name || '-',

          code:
            item.medicine_code || '-',

          systemStock:
            this.toNumber(item.system_stock),

          physicalStock:
            item.physical_stock === null
              ? null
              : this.toNumber(item.physical_stock),

          variance:
            item.variance === null
              ? null
              : this.toNumber(item.variance),

          status:
            item.status || 'Pending',

          sessionStatus:
            session.status || 'Open'

        });

      }
    }
  }

  // =====================================================
  // SELECT REPORT
  // =====================================================

  selectReport(report: ReportType | string): void {

    this.selectedReport = report as ReportType;

    this.searchTerm = '';

    this.selectedPaymentMethod = 'All';

    this.errorMessage = '';

    this.updateSummaryCards();

    this.cdr.markForCheck();
  }

  get activeReportDescription(): string {

    return this.reportMenu.find(
      item => item.title === this.selectedReport
    )?.description ?? 'View pharmacy reports';

  }

  // =====================================================
  // DATE HELPERS
  // =====================================================

  private dateToString(date: Date): string {

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private setDateRange(period: string): void {

    const today = new Date();

    const start = new Date(today);
    const end = new Date(today);

    if (period === 'Yesterday') {

      start.setDate(today.getDate() - 1);
      end.setDate(today.getDate() - 1);

    } else if (period === 'This Week') {

      const day = today.getDay();

      const mondayOffset =
        day === 0 ? -6 : 1 - day;

      start.setDate(
        today.getDate() + mondayOffset
      );

    } else if (period === 'This Month') {

      start.setDate(1);

    }

    this.startDate = this.dateToString(start);
    this.endDate = this.dateToString(end);
  }

  onPeriodChange(): void {

    if (this.selectedPeriod !== 'Custom') {

      this.setDateRange(this.selectedPeriod);

    }

    this.errorMessage = '';

    this.updateSummaryCards();
  }

  onDateChange(): void {

    if (
      this.startDate &&
      this.endDate &&
      this.startDate > this.endDate
    ) {

      this.errorMessage =
        'Start Date cannot be after End Date.';

      this.cdr.markForCheck();

      return;
    }

    this.errorMessage = '';

    this.updateSummaryCards();

    this.cdr.markForCheck();
  }

  // =====================================================
  // DATE FILTER
  // =====================================================

  private isDateInRange(value: string): boolean {

    if (!value) {
      return false;
    }

    const date = value.substring(0, 10);

    if (
      this.startDate &&
      date < this.startDate
    ) {
      return false;
    }

    if (
      this.endDate &&
      date > this.endDate
    ) {
      return false;
    }

    return true;
  }

  // =====================================================
  // SEARCH FILTER
  // =====================================================

  private matchesSearch(values: unknown[]): boolean {

    const search =
      this.searchTerm.trim().toLowerCase();

    if (!search) {
      return true;
    }

    return values.some(value =>
      String(value ?? '')
        .toLowerCase()
        .includes(search)
    );
  }

  // =====================================================
  // FILTERED SALES
  // =====================================================

  get filteredSalesReports(): SalesRow[] {

    return this.salesReports.filter(row =>

      this.isDateInRange(row.date) &&

      this.matchesSearch([
        row.invoice,
        row.customer,
        row.payment,
        row.status,
        row.date
      ])

    );
  }

  // =====================================================
  // FILTERED COLLECTIONS
  // =====================================================

  get filteredCollectionReports(): CollectionRow[] {

    return this.collectionReports.filter(row =>

      this.isDateInRange(row.date) &&

      (
        this.selectedPaymentMethod === 'All' ||
        row.method === this.selectedPaymentMethod
      ) &&

      this.matchesSearch([
        row.paymentNumber,
        row.invoice,
        row.customer,
        row.method,
        row.reference,
        row.status,
        row.date
      ])

    );
  }

  // =====================================================
  // FILTERED INVENTORY
  // =====================================================

  get filteredInventoryReports(): InventoryRow[] {

    return this.inventoryReports.filter(row =>

      this.matchesSearch([
        row.code,
        row.name,
        row.category,
        row.unit,
        row.status,
        row.expiryDate
      ])

    );
  }

  // =====================================================
  // FILTERED STOCK TAKING
  // =====================================================

  get filteredStockTakingReports(): StockTakingRow[] {

    return this.stockTakingReports.filter(row =>

      this.isDateInRange(row.date) &&

      this.matchesSearch([
        row.sessionId,
        row.medicine,
        row.code,
        row.status,
        row.sessionStatus
      ])

    );
  }

  // =====================================================
  // SUMMARY CALCULATIONS
  // =====================================================

  private calculateAllSummaries(): void {

    const validCollections = this.payments.filter(payment =>

      payment.status === 'Paid' ||
      payment.status === 'Partially Paid'

    );

    const refundedPayments = this.payments.filter(
      payment => payment.status === 'Refunded'
    );

    this.totalCollected = validCollections.reduce(

      (sum, payment) =>
        sum + this.toNumber(payment.amount_received),

      0

    );

    this.totalRefunded = refundedPayments.reduce(

      (sum, payment) =>
        sum + this.toNumber(payment.amount_received),

      0

    );

    this.collectionTransactions =
      validCollections.length;

    this.totalSalesAmount = this.payments.reduce(

      (sum, payment) =>
        sum + this.toNumber(payment.amount_due),

      0

    );

    this.totalOutstanding = this.payments

      .filter(payment =>
        payment.status === 'Pending' ||
        payment.status === 'Partially Paid'
      )

      .reduce(

        (sum, payment) =>
          sum + this.toNumber(payment.balance),

        0

      );

    this.totalInventoryValue =
      this.inventoryReports.reduce(

        (sum, medicine) =>
          sum + medicine.stockValue,

        0

      );

    this.totalMedicineUnits =
      this.inventoryReports.reduce(

        (sum, medicine) =>
          sum + medicine.quantity,

        0

      );

    this.lowStockCount =
      this.inventoryReports.filter(

        medicine => medicine.status === 'Low Stock'

      ).length;

    this.outOfStockCount =
      this.inventoryReports.filter(

        medicine => medicine.status === 'Out of Stock'

      ).length;

    const today = this.dateToString(new Date());

    this.expiredMedicineCount =
      this.inventoryReports.filter(

        medicine =>
          !!medicine.expiryDate &&
          medicine.expiryDate < today

      ).length;

    this.stockTakingCount =
      this.stockSessions.length;

    this.stockVarianceCount =
      this.stockTakingReports.filter(

        item =>
          item.variance !== null &&
          item.variance !== 0

      ).length;

    this.updateSummaryCards();
  }

  // =====================================================
  // UPDATE SUMMARY CARDS
  // =====================================================

  updateSummaryCards(): void {

    const sales = this.filteredSalesReports;

    const collections = this.filteredCollectionReports;

    const salesTotal = sales.reduce(

      (sum, row) => sum + row.amount,

      0

    );

    const collected = collections

      .filter(row =>
        row.status === 'Paid' ||
        row.status === 'Partially Paid'
      )

      .reduce(

        (sum, row) => sum + row.amount,

        0

      );

    this.reportSummaries = [];

    if (this.selectedReport === 'Sales Report') {

      this.reportSummaries = [

        {
          title: 'Total Sales',
          value: this.formatCurrency(salesTotal),
          description: 'Billing amount',
          icon: 'bi bi-cart-check',
          type: 'blue'
        },

        {
          title: 'Collected',
          value: this.formatCurrency(collected),
          description: 'Actual amount received',
          icon: 'bi bi-cash-stack',
          type: 'green'
        },

        {
          title: 'Outstanding',
          value: this.formatCurrency(
            sales.reduce(
              (sum, row) => sum + row.balance,
              0
            )
          ),
          description: 'Unpaid balance',
          icon: 'bi bi-hourglass-split',
          type: 'orange'
        },

        {
          title: 'Transactions',
          value: this.formatNumber(sales.length),
          description: 'Payment records',
          icon: 'bi bi-receipt',
          type: 'purple'
        }

      ];
    }

    if (
      this.selectedReport === 'Revenue Report' ||
      this.selectedReport === 'Collection Report'
    ) {

      this.reportSummaries = [

        {
          title: 'Total Collected',
          value: this.formatCurrency(collected),
          description: 'Paid and partially paid',
          icon: 'bi bi-cash-stack',
          type: 'green'
        },

        {
          title: 'Transactions',
          value: this.formatNumber(
            collections.filter(row =>
              row.status === 'Paid' ||
              row.status === 'Partially Paid'
            ).length
          ),
          description: 'Successful collections',
          icon: 'bi bi-receipt',
          type: 'blue'
        },

        {
          title: 'Refunded',
          value: this.formatCurrency(
            collections
              .filter(row => row.status === 'Refunded')
              .reduce(
                (sum, row) => sum + row.amount,
                0
              )
          ),
          description: 'Refunded payments shown separately',
          icon: 'bi bi-arrow-counterclockwise',
          type: 'orange'
        },

        {
          title: 'Outstanding',
          value: this.formatCurrency(
            sales.reduce(
              (sum, row) => sum + row.balance,
              0
            )
          ),
          description: 'Remaining balance',
          icon: 'bi bi-hourglass-split',
          type: 'purple'
        }

      ];
    }

    if (this.selectedReport === 'Inventory Report') {

      const inventory = this.filteredInventoryReports;

      this.reportSummaries = [

        {
          title: 'Medicines',
          value: this.formatNumber(inventory.length),
          description: 'Registered medicines',
          icon: 'bi bi-capsule',
          type: 'blue'
        },

        {
          title: 'Stock Units',
          value: this.formatNumber(
            inventory.reduce(
              (sum, row) => sum + row.quantity,
              0
            )
          ),
          description: 'Current total quantity',
          icon: 'bi bi-box-seam',
          type: 'green'
        },

        {
          title: 'Low Stock',
          value: this.formatNumber(
            inventory.filter(
              row => row.status === 'Low Stock'
            ).length
          ),
          description: 'At or below reorder level',
          icon: 'bi bi-exclamation-triangle',
          type: 'orange'
        },

        {
          title: 'Stock Value',
          value: this.formatCurrency(
            inventory.reduce(
              (sum, row) => sum + row.stockValue,
              0
            )
          ),
          description: 'Quantity × cost price',
          icon: 'bi bi-cash-stack',
          type: 'purple'
        }

      ];
    }

    if (this.selectedReport === 'Stock Taking Report') {

      const stockTaking = this.filteredStockTakingReports;

      this.reportSummaries = [

        {
          title: 'Sessions',
          value: this.formatNumber(
            new Set(
              stockTaking.map(row => row.sessionId)
            ).size
          ),
          description: 'Stock taking sessions',
          icon: 'bi bi-clipboard-check',
          type: 'blue'
        },

        {
          title: 'Counted Items',
          value: this.formatNumber(
            stockTaking.filter(
              row => row.physicalStock !== null
            ).length
          ),
          description: 'Items physically counted',
          icon: 'bi bi-check2-square',
          type: 'green'
        },

        {
          title: 'Variances',
          value: this.formatNumber(
            stockTaking.filter(
              row =>
                row.variance !== null &&
                row.variance !== 0
            ).length
          ),
          description: 'Items with differences',
          icon: 'bi bi-exclamation-triangle',
          type: 'orange'
        },

        {
          title: 'Completed Sessions',
          value: this.formatNumber(
            new Set(
              stockTaking
                .filter(
                  row => row.sessionStatus === 'Completed'
                )
                .map(row => row.sessionId)
            ).size
          ),
          description: 'Completed counts',
          icon: 'bi bi-check-circle',
          type: 'purple'
        }

      ];
    }

    this.cdr.markForCheck();
  }

  // =====================================================
  // FILTERED SUMMARY GETTERS
  // =====================================================

  get totalTransactions(): number {

    return this.filteredSalesReports.length;

  }

  get completedTransactions(): number {

    return this.filteredSalesReports.filter(
      row => row.status === 'Paid'
    ).length;

  }

  get pendingTransactions(): number {

    return this.filteredSalesReports.filter(
      row =>
        row.status === 'Pending' ||
        row.status === 'Partially Paid'
    ).length;

  }

  get totalSales(): number {

    return this.filteredSalesReports.reduce(

      (sum, row) => sum + row.amount,

      0

    );

  }

  get totalCollectionForPeriod(): number {

    return this.filteredCollectionReports

      .filter(row =>
        row.status === 'Paid' ||
        row.status === 'Partially Paid'
      )

      .reduce(

        (sum, row) => sum + row.amount,

        0

      );

  }

  // =====================================================
  // FORMATTERS
  // =====================================================

  private toNumber(value: unknown): number {

    const parsed = Number(value ?? 0);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  private getStockStatus(
    quantity: number,
    reorderLevel: number
  ): string {

    if (quantity <= 0) {
      return 'Out of Stock';
    }

    if (quantity <= reorderLevel) {
      return 'Low Stock';
    }

    return 'In Stock';
  }

  formatCurrency(value: number): string {

    return new Intl.NumberFormat('en-TZ', {

      style: 'currency',

      currency: 'TZS',

      maximumFractionDigits: 0

    }).format(value || 0);

  }

  formatNumber(value: number): string {

    return new Intl.NumberFormat('en-US')
      .format(value || 0);

  }

  formatDate(value: string): string {

    if (!value) {
      return '-';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value.substring(0, 10);
    }

    return date.toLocaleDateString('en-GB');

  }

  getStatusClass(status: string): string {

    const value = status.toLowerCase();

    if (
      value === 'paid' ||
      value === 'completed' ||
      value === 'matched' ||
      value === 'adjusted' ||
      value === 'in stock'
    ) {
      return 'status-completed';
    }

    if (
      value === 'pending' ||
      value === 'partially paid' ||
      value === 'open' ||
      value === 'low stock'
    ) {
      return 'status-pending';
    }

    if (
      value === 'refunded' ||
      value === 'shortage' ||
      value === 'out of stock' ||
      value === 'rejected'
    ) {
      return 'status-cancelled';
    }

    return '';
  }

  getPaymentClass(payment: string): string {

    switch (payment.toLowerCase()) {

      case 'cash':
        return 'payment-cash';

      case 'mobile money':
        return 'payment-mobile';

      case 'bank':
        return 'payment-card';

      case 'insurance':
        return 'payment-card';

      default:
        return '';

    }
  }

  // =====================================================
  // APPLY FILTERS
  // =====================================================

  async generateReport(): Promise<void> {

    if (
      this.selectedPeriod === 'Custom' &&
      this.startDate &&
      this.endDate &&
      this.startDate > this.endDate
    ) {

      this.errorMessage =
        'Start Date cannot be after End Date.';

      this.cdr.markForCheck();

      return;
    }

    this.errorMessage = '';

    this.updateSummaryCards();
  }

  clearFilters(): void {

    this.searchTerm = '';

    this.selectedPeriod = 'Today';

    this.selectedPaymentMethod = 'All';

    this.setDateRange('Today');

    this.errorMessage = '';

    this.updateSummaryCards();
  }

  // =====================================================
  // REPORT EXPORT DATA
  // =====================================================

  private getExportRows(): Record<string, unknown>[] {

    switch (this.selectedReport) {

      case 'Sales Report':

        return this.filteredSalesReports.map(row => ({

          Date: this.formatDate(row.date),
          Invoice: row.invoice,
          Customer: row.customer,
          Amount: row.amount,
          Received: row.received,
          Balance: row.balance,
          Payment: row.payment,
          Status: row.status

        }));

      case 'Revenue Report':
      case 'Collection Report':

        return this.filteredCollectionReports.map(row => ({

          Date: this.formatDate(row.date),
          Payment: row.paymentNumber,
          Invoice: row.invoice,
          Customer: row.customer,
          Method: row.method,
          Reference: row.reference,
          AmountReceived: row.amount,
          Status: row.status

        }));

      case 'Inventory Report':

        return this.filteredInventoryReports.map(row => ({

          Code: row.code,
          Medicine: row.name,
          Category: row.category,
          Unit: row.unit,
          Quantity: row.quantity,
          ReorderLevel: row.reorderLevel,
          CostPrice: row.costPrice,
          SellingPrice: row.sellingPrice,
          StockValue: row.stockValue,
          ExpiryDate: row.expiryDate,
          Status: row.status

        }));

      case 'Stock Taking Report':

        return this.filteredStockTakingReports.map(row => ({

          Date: this.formatDate(row.date),
          Session: row.sessionId,
          Medicine: row.medicine,
          Code: row.code,
          SystemStock: row.systemStock,
          PhysicalStock: row.physicalStock,
          Variance: row.variance,
          Status: row.status,
          SessionStatus: row.sessionStatus

        }));

    }
  }

  private getReportFileName(): string {

    return this.selectedReport

      .toLowerCase()

      .replace(/[^a-z0-9]+/g, '-')

      .replace(/^-|-$/g, '');

  }

  // =====================================================
  // EXPORT EXCEL
  // =====================================================

  exportReport(): void {

    const rows = this.getExportRows();

    if (!rows.length) {

      this.errorMessage =
        'There are no records to export.';

      this.cdr.markForCheck();

      return;
    }

    const worksheet =
      XLSX.utils.json_to_sheet(rows);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(

      workbook,

      worksheet,

      this.selectedReport.substring(0, 31)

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

    const rows = this.getExportRows();

    if (!rows.length) {

      this.errorMessage =
        'There are no records to export.';

      this.cdr.markForCheck();

      return;
    }

    const doc = new jsPDF({

      orientation: 'landscape',

      unit: 'mm',

      format: 'a4'

    });

    doc.setFontSize(17);

    doc.setTextColor(18, 50, 99);

    doc.text(
      'MEDICS Pharmacy Management System',
      14,
      17
    );

    doc.setFontSize(12);

    doc.setTextColor(50, 60, 75);

    doc.text(
      this.selectedReport,
      14,
      26
    );

    doc.setFontSize(9);

    doc.text(
      `Period: ${this.selectedPeriod} (${this.startDate} to ${this.endDate})`,
      14,
      33
    );

    const headers =
      Object.keys(rows[0]);

    const body = rows.map(row =>

      headers.map(header =>
        String(row[header] ?? '-')
      )

    );

    autoTable(doc, {

      startY: 40,

      head: [headers],

      body,

      theme: 'grid',

      styles: {

        fontSize: 7,

        cellPadding: 2

      },

      headStyles: {

        fillColor: [18, 50, 99],

        textColor: [255, 255, 255]

      },

      margin: {

        left: 12,

        right: 12

      }

    });

    doc.save(
      `${this.getReportFileName()}.pdf`
    );

  }

  // =====================================================
  // PRINT
  // =====================================================

  printReport(): void {

    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }

  }
}
