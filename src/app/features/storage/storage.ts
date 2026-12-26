
import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  OnDestroy
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';

type StorageSubModule =
  | 'inventory'
  | 'stock-levels'
  | 'stock-taking'
  | 'bin-card'
  | 'expiry'
  | 'pricing'
  | 'dda-box'
  | 'receiving';

type MedicineStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

type StockStatus =
  | 'Not Counted'
  | 'Matched'
  | 'Shortage'
  | 'Overage'
  | 'Adjusted';

interface Medicine {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  costPrice: number;
  margin: number;
  sellingPrice: number;
  expiryDate: string;
  supplier: string;
  status: MedicineStatus;
  classification?: 'Ordinary' | 'DDA';
}

interface GoodsReceivedBatch {
  id: number;
  medicineId: number;
  medicineName: string;
  medicineCode: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  supplier: string;
  deliveryReference: string;
  receivedBy: string;
  receivedAt: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

interface StockMovement {
  id: number;
  medicineId: number;
  date: string;
  reference: string;
  type: 'Opening' | 'Received' | 'Dispensed' | 'Adjustment';
  quantity: number;
  balance: number;
  remarks: string;
}

interface StockTakingItem {
  id: number;
  medicineId: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  systemStock: number;
  physicalStock: number | null;
  variance: number;
  status: StockStatus;
  lastCounted: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

interface ApiMedicineCategory {
  id: number;
  category: string;
  category_label: string;
  name: string;
  description: string;
  is_active: boolean;
  active: boolean;
}

interface ApiMedicine {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorder_level: number;
  cost_price: number | string;
  margin: number | string;
  selling_price: number | string;
  expiry_date: string;
  supplier: string;
  classification: 'Ordinary' | 'DDA';
  status: MedicineStatus;
}

interface ApiGoodsReceivedBatch {
  id: number;
  medicine: number;
  medicine_name: string;
  medicine_code: string;
  batch_number: string;
  quantity: number;
  expiry_date: string;
  supplier: string;
  delivery_reference: string;
  received_by: number | null;
  received_by_name: string;
  received_at: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
  approved_by: number | null;
  approved_by_name: string;
  approved_at: string | null;
  rejection_reason: string;
}

interface ApiStockMovement {
  id: number;
  medicine: number;
  medicine_name: string;
  medicine_code: string;
  date: string;
  reference: string;
  type: 'Opening' | 'Received' | 'Dispensed' | 'Adjustment';
  quantity: number;
  balance: number;
  remarks: string;
}

interface ApiStockTakingItem {
  id: number;
  session: number;
  medicine: number;
  medicine_name: string;
  medicine_code: string;
  category: string;
  unit: string;
  system_stock: number;
  physical_stock: number | null;
  variance: number;
  status: StockStatus;
  last_counted: string | null;
}

interface ApiStockTakingSession {
  id: number;
  created_by: number;
  created_by_name: string;
  status: 'Open' | 'Completed';
  created_at: string;
  completed_at: string | null;
  items?: ApiStockTakingItem[];
}

@Component({
  selector: 'app-storage',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TopbarComponent
  ],
  templateUrl: './storage.html',
  styleUrl: './storage.css'
})
export class Storage implements OnInit, OnDestroy {

  private readonly authService = inject(AuthService);
  private readonly api = inject(ApiService);

  loading = false;
  saving = false;
  loadingError = '';

  private activeStockTakingSessionId: number | null = null;
  private loadingStockTaking = false;

  notificationMessage = '';
  notificationType: 'success' | 'error' | 'warning' = 'success';
  private notificationTimer: ReturnType<typeof setTimeout> | null = null;

  showDialog = false;
  dialogMode: 'confirm' | 'prompt' = 'confirm';
  dialogTitle = 'Confirm Action';
  dialogMessage = '';
  dialogInputLabel = '';
  dialogInput = '';
  dialogConfirmText = 'Confirm';
  private dialogAction: (() => void) | null = null;

  get username(): string {
    const user = this.authService.user();
    return user?.username || 'System User';
  }

  get role(): string {
    const user = this.authService.user();
    return user?.role?.name || 'Administrator';
  }

  activeSubModule: StorageSubModule = 'inventory';

  setSubModule(module: StorageSubModule): void {
    this.activeSubModule = module;

    if (module === 'stock-taking') {
      this.loadStockTaking();
    }
  }

  receivingSearch = '';

  approvalCredentials: Record<
    number,
    { username: string; password: string }
  > = {};

  receivingForm = {
    medicineId: 0,
    batchNumber: '',
    quantity: 0,
    expiryDate: '',
    supplier: '',
    deliveryReference: ''
  };

  goodsReceivedBatches: GoodsReceivedBatch[] = [];

  searchTerm = '';
  selectedCategory = 'All';

  stockFilter:
    | 'All'
    | 'In Stock'
    | 'Low Stock'
    | 'Out of Stock'
    | 'Expired' = 'All';

  expiryFilter:
    | 'All'
    | 'Expired'
    | 'Expiring Soon'
    | 'Expiring'
    | 'Good' = 'All';

  stockSearchTerm = '';
  stockSelectedCategory = 'All';
  selectedStatus: 'All' | StockStatus = 'All';

  showForm = false;
  editingId: number | null = null;

  medicineForm = {
    code: '',
    name: '',
    category: '',
    unit: '',
    quantity: 0,
    reorderLevel: 10,
    costPrice: 0,
    margin: 20,
    sellingPrice: 0,
    expiryDate: '',
    supplier: '',
    classification: 'Ordinary' as 'Ordinary' | 'DDA'
  };

  medicines: Medicine[] = [];
  stockTakingItems: StockTakingItem[] = [];

  // Medicine categories from System Settings.
  categories: string[] = [];
  categoriesLoading = false;

  // Medicine units from System Settings.
  units: string[] = [];
  unitsLoading = false;

  get stockCategories(): string[] {
    return [...new Set(this.medicines.map(item => item.category))];
  }

  selectedMedicineId: number | null = null;
  stockMovements: StockMovement[] = [];

  ngOnInit(): void {
    this.loadStorageData();
    this.loadMedicineCategories();
    this.loadMedicineUnits();
  }

  ngOnDestroy(): void {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }
  }

  showNotification(
    message: string,
    type: 'success' | 'error' | 'warning' = 'success'
  ): void {
    this.notificationMessage = message;
    this.notificationType = type;

    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }

    this.notificationTimer = setTimeout(() => {
      this.clearNotification();
    }, 5000);
  }

  clearNotification(): void {
    this.notificationMessage = '';

    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
      this.notificationTimer = null;
    }
  }

  requestConfirmation(
    message: string,
    action: () => void,
    title = 'Confirm Action',
    confirmText = 'Confirm'
  ): void {
    this.dialogMode = 'confirm';
    this.dialogTitle = title;
    this.dialogMessage = message;
    this.dialogConfirmText = confirmText;
    this.dialogInput = '';
    this.dialogInputLabel = '';
    this.dialogAction = action;
    this.showDialog = true;
  }

  requestTextInput(
    message: string,
    action: (value: string) => void,
    title = 'Enter Details',
    inputLabel = 'Reason'
  ): void {
    this.dialogMode = 'prompt';
    this.dialogTitle = title;
    this.dialogMessage = message;
    this.dialogInputLabel = inputLabel;
    this.dialogInput = '';
    this.dialogConfirmText = 'Submit';
    this.dialogAction = () => action(this.dialogInput.trim());
    this.showDialog = true;
  }

  confirmDialog(): void {
    if (
      this.dialogMode === 'prompt' &&
      !this.dialogInput.trim()
    ) {
      this.showNotification(
        'Please enter the required information.',
        'warning'
      );
      return;
    }

    const action = this.dialogAction;
    this.closeDialog();
    action?.();
  }

  closeDialog(): void {
    this.showDialog = false;
    this.dialogAction = null;
    this.dialogInput = '';
    this.dialogMessage = '';
  }

  // =========================================================
  // MEDICINE CATEGORIES FROM SYSTEM SETTINGS
  // =========================================================

  loadMedicineCategories(): void {
    this.categoriesLoading = true;

    this.api.get<
      PaginatedResponse<ApiMedicineCategory> | ApiMedicineCategory[]
    >(
      'administration/settings/?category=medicineCategories&active=true'
    ).subscribe({
      next: response => {
        const records = Array.isArray(response)
          ? response
          : response.results || [];

        this.categories = [
          ...new Set(
            records
              .filter(item =>
                item.active === true || item.is_active === true
              )
              .map(item => item.name?.trim())
              .filter((name): name is string => !!name)
          )
        ];

        this.categoriesLoading = false;

        if (
          this.medicineForm.category &&
          !this.categories.includes(this.medicineForm.category)
        ) {
          this.medicineForm.category = '';
        }
      },
      error: error => {
        this.categoriesLoading = false;
        this.categories = [];

        console.error(
          'Medicine categories loading error:',
          error
        );

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to load medicine categories from System Settings.'
          ),
          'error'
        );
      }
    });
  }

  // =========================================================
  // MEDICINE UNITS FROM SYSTEM SETTINGS
  // =========================================================

  loadMedicineUnits(): void {
    this.unitsLoading = true;

    this.api.get<
      PaginatedResponse<ApiMedicineCategory> | ApiMedicineCategory[]
    >(
      'administration/settings/?category=units&active=true'
    ).subscribe({
      next: response => {
        const records = Array.isArray(response)
          ? response
          : response.results || [];

        const activeUnits = records
          .filter(item =>
            item.active === true || item.is_active === true
          )
          .map(item => item.name?.trim())
          .filter((name): name is string => !!name);

        this.units = [...new Set(activeUnits)];

        // Preserve the current unit when editing an existing medicine.
        const currentUnit = this.medicineForm.unit?.trim();

        if (
          currentUnit &&
          !this.units.includes(currentUnit)
        ) {
          this.units.push(currentUnit);
        }

        this.unitsLoading = false;
      },
      error: error => {
        this.unitsLoading = false;

        // Do not introduce hardcoded fallback units.
        this.units = [];

        console.error(
          'Medicine units loading error:',
          error
        );

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to load medicine units from System Settings.'
          ),
          'error'
        );
      }
    });
  }

  // =========================================================
  // LOAD STORAGE DATA
  // =========================================================

  loadStorageData(): void {
    this.loading = true;
    this.loadingError = '';

    forkJoin({
      medicines: this.api.get<PaginatedResponse<ApiMedicine>>(
        'storage/medicines/'
      ),
      receipts: this.api.get<PaginatedResponse<ApiGoodsReceivedBatch>>(
        'storage/goods-received/'
      ),
      movements: this.api.get<PaginatedResponse<ApiStockMovement>>(
        'storage/stock-movements/'
      )
    }).subscribe({
      next: response => {
        this.medicines = (response.medicines.results || []).map(
          item => this.mapMedicine(item)
        );

        this.goodsReceivedBatches = (
          response.receipts.results || []
        ).map(item => this.mapGoodsReceipt(item));

        this.stockMovements = (
          response.movements.results || []
        ).map(item => this.mapStockMovement(item));

        if (
          this.selectedMedicineId === null ||
          !this.medicines.some(
            item => item.id === this.selectedMedicineId
          )
        ) {
          this.selectedMedicineId = this.medicines.length
            ? this.medicines[0].id
            : null;
        }

        this.medicines.forEach(medicine => {
          this.approvalCredentials[medicine.id] ??= {
            username: '',
            password: ''
          };
        });

        this.goodsReceivedBatches.forEach(receipt => {
          this.approvalCredentials[receipt.id] ??= {
            username: '',
            password: ''
          };
        });

        this.receivingForm.medicineId =
          this.medicines[0]?.id ?? 0;

        this.receivingForm.supplier =
          this.medicines[0]?.supplier ?? '';

        this.loading = false;

        if (this.activeSubModule === 'stock-taking') {
          this.loadStockTaking();
        }
      },
      error: error => {
        this.loading = false;

        this.loadingError = this.getErrorMessage(
          error,
          'Failed to load Storage data.'
        );

        this.showNotification(this.loadingError, 'error');
        console.error('Storage loading error:', error);
      }
    });
  }

  private mapMedicine(item: ApiMedicine): Medicine {
    return {
      id: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      quantity: Number(item.quantity),
      reorderLevel: Number(item.reorder_level),
      costPrice: Number(item.cost_price),
      margin: Number(item.margin),
      sellingPrice: Number(item.selling_price),
      expiryDate: item.expiry_date,
      supplier: item.supplier || '',
      status: item.status,
      classification: item.classification || 'Ordinary'
    };
  }

  private mapGoodsReceipt(
    item: ApiGoodsReceivedBatch
  ): GoodsReceivedBatch {
    return {
      id: item.id,
      medicineId: item.medicine,
      medicineName: item.medicine_name,
      medicineCode: item.medicine_code,
      batchNumber: item.batch_number,
      quantity: Number(item.quantity),
      expiryDate: item.expiry_date,
      supplier: item.supplier,
      deliveryReference: item.delivery_reference || '',
      receivedBy: item.received_by_name || '',
      receivedAt: item.received_at,
      status: item.status,
      approvedBy: item.approved_by_name || '',
      approvedAt: item.approved_at || undefined,
      rejectionReason: item.rejection_reason || ''
    };
  }

  private mapStockMovement(
    item: ApiStockMovement
  ): StockMovement {
    return {
      id: item.id,
      medicineId: item.medicine,
      date: item.date,
      reference: item.reference || '',
      type: item.type,
      quantity: Number(item.quantity),
      balance: Number(item.balance),
      remarks: item.remarks || ''
    };
  }

  private mapStockTakingItem(
    item: ApiStockTakingItem
  ): StockTakingItem {
    return {
      id: item.id,
      medicineId: item.medicine,
      code: item.medicine_code,
      name: item.medicine_name,
      category: item.category,
      unit: item.unit,
      systemStock: Number(item.system_stock),
      physicalStock:
        item.physical_stock === null
          ? null
          : Number(item.physical_stock),
      variance: Number(item.variance),
      status: item.status,
      lastCounted: item.last_counted || 'Not counted'
    };
  }

  private getErrorMessage(error: any, fallback: string): string {
    if (error?.error?.detail) {
      return error.error.detail;
    }

    if (error?.error?.message) {
      return error.error.message;
    }

    if (error?.error && typeof error.error === 'object') {
      const firstKey = Object.keys(error.error)[0];

      if (firstKey) {
        const value = error.error[firstKey];

        if (Array.isArray(value)) {
          return String(value[0]);
        }

        return String(value);
      }
    }

    return error?.message || fallback;
  }

  // =========================================================
  // STOCK TAKING
  // =========================================================

  loadStockTaking(): void {
    if (this.loadingStockTaking) {
      return;
    }

    if (this.medicines.length === 0) {
      this.stockTakingItems = [];
      return;
    }

    this.loadingStockTaking = true;

    this.api.get<PaginatedResponse<ApiStockTakingSession>>(
      'storage/stock-taking-sessions/'
    ).subscribe({
      next: response => {
        const sessions = response.results || [];

        const openSession = sessions
          .filter(item => item.status === 'Open')
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )[0];

        if (openSession) {
          this.activeStockTakingSessionId = openSession.id;

          const sessionItems = openSession.items || [];

          this.stockTakingItems = sessionItems.map(
            item => this.mapStockTakingItem(item)
          );

          this.loadingStockTaking = false;

          const missingMedicines = this.medicines.filter(
            medicine =>
              !this.stockTakingItems.some(
                item => item.medicineId === medicine.id
              )
          );

          if (missingMedicines.length > 0) {
            console.warn(
              'Medicines missing from the open stock-taking session:',
              missingMedicines.map(item => item.name)
            );

            this.showNotification(
              `${missingMedicines.length} medicine(s) are missing from the active stock-taking session. Backend session synchronization is required.`,
              'warning'
            );
          }

          return;
        }

        this.loadingStockTaking = false;
        this.createStockTakingSession();
      },
      error: error => {
        this.loadingStockTaking = false;

        console.error('Stock taking loading error:', error);

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to load stock taking records.'
          ),
          'error'
        );
      }
    });
  }

  private createStockTakingSession(): void {
    if (this.medicines.length === 0) {
      this.stockTakingItems = [];
      return;
    }

    this.api.post<ApiStockTakingSession>(
      'storage/stock-taking-sessions/',
      {}
    ).subscribe({
      next: response => {
        this.activeStockTakingSessionId = response.id;

        this.stockTakingItems = (
          response.items || []
        ).map(item => this.mapStockTakingItem(item));

        const missingMedicines = this.medicines.filter(
          medicine =>
            !this.stockTakingItems.some(
              item => item.medicineId === medicine.id
            )
        );

        if (missingMedicines.length > 0) {
          this.showNotification(
            `${missingMedicines.length} medicine(s) were not returned by the backend when creating the stock-taking session.`,
            'warning'
          );
        }
      },
      error: error => {
        console.error('Stock taking session creation error:', error);

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to create stock taking session.'
          ),
          'error'
        );
      }
    });
  }

  get filteredStockItems(): StockTakingItem[] {
    const search = this.stockSearchTerm.trim().toLowerCase();

    return this.stockTakingItems.filter(item => {
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.code.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search);

      const matchesCategory =
        this.stockSelectedCategory === 'All' ||
        item.category === this.stockSelectedCategory;

      const matchesStatus =
        this.selectedStatus === 'All' ||
        item.status === this.selectedStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }

  get totalItems(): number {
    return this.stockTakingItems.length;
  }

  get countedItems(): number {
    return this.stockTakingItems.filter(
      item => item.physicalStock !== null
    ).length;
  }

  get matchedItems(): number {
    return this.stockTakingItems.filter(
      item => item.status === 'Matched'
    ).length;
  }

  get varianceItems(): number {
    return this.stockTakingItems.filter(
      item =>
        item.status === 'Shortage' ||
        item.status === 'Overage'
    ).length;
  }

  get adjustableItems(): number {
    return this.stockTakingItems.filter(
      item =>
        item.physicalStock !== null &&
        item.status !== 'Adjusted'
    ).length;
  }

  updatePhysicalStock(
    item: StockTakingItem,
    value: number | string | null
  ): void {
    if (value === null || value === '' || value === undefined) {
      item.physicalStock = null;
      item.variance = 0;
      item.status = 'Not Counted';
      return;
    }

    const quantity = Number(value);

    if (
      Number.isNaN(quantity) ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      item.physicalStock = null;
      item.variance = 0;
      item.status = 'Not Counted';
      return;
    }

    item.physicalStock = Math.floor(quantity);
    this.calculateVariance(item);
  }

  calculateVariance(item: StockTakingItem): void {
    if (item.physicalStock === null) {
      item.variance = 0;
      item.status = 'Not Counted';
      return;
    }

    const medicine = this.medicines.find(
      medicine => medicine.id === item.medicineId
    );

    if (medicine) {
      item.systemStock = medicine.quantity;
    }

    item.variance = item.physicalStock - item.systemStock;
    item.status = this.calculateStockStatus(item.variance);
  }

  private calculateStockStatus(variance: number): StockStatus {
    if (variance === 0) {
      return 'Matched';
    }

    return variance < 0 ? 'Shortage' : 'Overage';
  }

  saveStockTaking(): void {
    const counted = this.stockTakingItems.filter(
      item => item.physicalStock !== null
    );

    if (counted.length === 0) {
      this.showNotification(
        'Please enter physical stock for at least one medicine.',
        'warning'
      );
      return;
    }

    if (this.saving) {
      return;
    }

    this.saving = true;

    const requests = counted.map(item =>
      this.api.patch<ApiStockTakingItem>(
        `storage/stock-taking-items/${item.id}/`,
        {
          physical_stock: item.physicalStock
        }
      )
    );

    forkJoin(requests).subscribe({
      next: responses => {
        responses.forEach(response => {
          const updated = this.mapStockTakingItem(response);

          const index = this.stockTakingItems.findIndex(
            item => item.id === updated.id
          );

          if (index !== -1) {
            this.stockTakingItems[index] = updated;
          }
        });

        this.saving = false;

        this.showNotification(
          `Stock taking saved successfully. ${counted.length} medicine(s) counted.`,
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to save stock taking counts.'
          ),
          'error'
        );

        console.error('Saving stock count error:', error);
      }
    });
  }

  applyStockAdjustment(): void {
    const itemsToAdjust = this.stockTakingItems.filter(
      item =>
        item.physicalStock !== null &&
        item.status !== 'Adjusted'
    );

    if (itemsToAdjust.length === 0) {
      this.showNotification(
        'There are no counted items waiting for stock adjustment.',
        'warning'
      );
      return;
    }

    const hasVariance = itemsToAdjust.some(
      item => item.variance !== 0
    );

    let message =
      `You are about to adjust ${itemsToAdjust.length} medicine(s).`;

    if (hasVariance) {
      message +=
        '\n\nThis will update Inventory System Stock to the Physical Stock count.';
    }

    message += '\n\nDo you want to continue?';

    this.requestConfirmation(
      message,
      () => this.executeStockAdjustment(itemsToAdjust),
      'Apply Stock Adjustment',
      'Apply Adjustment'
    );
  }

  private executeStockAdjustment(
    itemsToAdjust: StockTakingItem[]
  ): void {
    if (this.saving) {
      return;
    }

    this.saving = true;

    const requests = itemsToAdjust.map(item =>
      this.api.post<ApiStockTakingItem>(
        `storage/stock-taking-items/${item.id}/adjust/`,
        {}
      )
    );

    forkJoin(requests).subscribe({
      next: responses => {
        responses.forEach(response => {
          const updated = this.mapStockTakingItem(response);

          const index = this.stockTakingItems.findIndex(
            item => item.id === updated.id
          );

          if (index !== -1) {
            this.stockTakingItems[index] = updated;
          }
        });

        this.saving = false;
        this.loadStorageData();

        this.showNotification(
          `Stock adjustment completed successfully. ${itemsToAdjust.length} medicine(s) adjusted.`,
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to apply stock adjustments.'
          ),
          'error'
        );

        console.error('Stock adjustment error:', error);
      }
    });
  }

  adjustSingleItem(item: StockTakingItem): void {
    if (item.physicalStock === null) {
      this.showNotification(
        'Please enter physical stock before adjustment.',
        'warning'
      );
      return;
    }

    const message =
      `Adjust stock for ${item.name}?\n\n` +
      `System Stock: ${this.formatNumber(item.systemStock)}\n` +
      `Physical Stock: ${this.formatNumber(item.physicalStock)}\n\n` +
      `The Inventory stock will be changed to ${this.formatNumber(item.physicalStock)}.`;

    this.requestConfirmation(
      message,
      () => this.executeSingleItemAdjustment(item),
      'Adjust Medicine Stock',
      'Adjust Stock'
    );
  }

  private executeSingleItemAdjustment(
    item: StockTakingItem
  ): void {
    if (this.saving) {
      return;
    }

    this.saving = true;

    this.api.post<ApiStockTakingItem>(
      `storage/stock-taking-items/${item.id}/adjust/`,
      {}
    ).subscribe({
      next: response => {
        const updated = this.mapStockTakingItem(response);

        const index = this.stockTakingItems.findIndex(
          current => current.id === updated.id
        );

        if (index !== -1) {
          this.stockTakingItems[index] = updated;
        }

        this.saving = false;
        this.loadStorageData();

        this.showNotification(
          `${item.name} stock adjusted successfully.`,
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to adjust medicine stock.'
          ),
          'error'
        );
      }
    });
  }

  resetCount(): void {
    this.requestConfirmation(
      'Are you sure you want to reset all physical counts?',
      () => {
        this.showNotification(
          'Counts already saved in the database cannot be reset from this screen. Please enter the correct physical quantities and save again.',
          'warning'
        );
      },
      'Reset Stock Count',
      'Continue'
    );
  }

  clearStockFilters(): void {
    this.stockSearchTerm = '';
    this.stockSelectedCategory = 'All';
    this.selectedStatus = 'All';
  }

  getStockTakingStatusClass(status: StockStatus): string {
    switch (status) {
      case 'Matched':
        return 'status-matched';
      case 'Shortage':
        return 'status-shortage';
      case 'Overage':
        return 'status-overage';
      case 'Adjusted':
        return 'status-adjusted';
      default:
        return 'status-not-counted';
    }
  }

  getVarianceClass(variance: number): string {
    if (variance === 0) {
      return 'variance-zero';
    }

    return variance < 0
      ? 'variance-negative'
      : 'variance-positive';
  }

  // =========================================================
  // INVENTORY
  // =========================================================

  get filteredMedicines(): Medicine[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.medicines.filter(medicine => {
      const matchesSearch =
        !search ||
        medicine.name.toLowerCase().includes(search) ||
        medicine.code.toLowerCase().includes(search) ||
        medicine.category.toLowerCase().includes(search) ||
        medicine.supplier.toLowerCase().includes(search);

      const matchesCategory =
        this.selectedCategory === 'All' ||
        medicine.category === this.selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }

  get stockLevelMedicines(): Medicine[] {
    return this.medicines.filter(medicine => {
      if (this.stockFilter === 'All') {
        return true;
      }

      return (
        this.getEffectiveStockStatus(medicine) ===
        this.stockFilter
      );
    });
  }

  get inStockCount(): number {
    return this.medicines.filter(
      medicine => medicine.status === 'In Stock'
    ).length;
  }

  get lowStockCount(): number {
    return this.medicines.filter(
      medicine => medicine.status === 'Low Stock'
    ).length;
  }

  get outOfStockCount(): number {
    return this.medicines.filter(
      medicine => medicine.status === 'Out of Stock'
    ).length;
  }

  get expiryMedicines(): Medicine[] {
    return this.medicines.filter(medicine => {
      if (this.expiryFilter === 'All') {
        return true;
      }

      return (
        this.getExpiryStatus(medicine.expiryDate) ===
        this.expiryFilter
      );
    });
  }

  get expiringSoonCount(): number {
    return this.medicines.filter(
      medicine =>
        this.getExpiryStatus(medicine.expiryDate) === 'Expiring Soon'
    ).length;
  }

  get goodExpiryCount(): number {
    return this.medicines.filter(
      medicine =>
        this.getExpiryStatus(medicine.expiryDate) === 'Good'
    ).length;
  }

  // =========================================================
  // MEDICINE FORM
  // =========================================================

  openAddForm(): void {
    this.editingId = null;

    this.medicineForm = {
      code: '',
      name: '',
      category: '',
      unit: '',
      quantity: 0,
      reorderLevel: 10,
      costPrice: 0,
      margin: 20,
      sellingPrice: 0,
      expiryDate: '',
      supplier: '',
      classification: 'Ordinary'
    };

    this.calculateSellingPrice();
    this.showForm = true;

    this.loadMedicineCategories();
    this.loadMedicineUnits();
  }

  editMedicine(medicine: Medicine): void {
    this.editingId = medicine.id;

    this.medicineForm = {
      code: medicine.code,
      name: medicine.name,
      category: medicine.category,
      unit: medicine.unit,
      quantity: medicine.quantity,
      reorderLevel: medicine.reorderLevel,
      costPrice: medicine.costPrice,
      margin: medicine.margin,
      sellingPrice: medicine.sellingPrice,
      expiryDate: medicine.expiryDate,
      supplier: medicine.supplier,
      classification: medicine.classification || 'Ordinary'
    };

    this.calculateSellingPrice();
    this.showForm = true;

    this.loadMedicineCategories();
    this.loadMedicineUnits();
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  calculateSellingPrice(): void {
    const cost = Number(this.medicineForm.costPrice) || 0;
    const margin = Number(this.medicineForm.margin) || 0;

    this.medicineForm.sellingPrice =
      cost + (cost * margin / 100);
  }

  saveMedicine(): void {
    const code = this.medicineForm.code.trim();
    const name = this.medicineForm.name.trim();
    const category = this.medicineForm.category;
    const unit = this.medicineForm.unit;
    const expiryDate = this.medicineForm.expiryDate;

    if (!code || !name || !category || !unit || !expiryDate) {
      this.showNotification(
        'Please fill all required fields.',
        'warning'
      );
      return;
    }

    if (!this.categories.includes(category)) {
      this.showNotification(
        'Please select a valid medicine category from System Settings.',
        'warning'
      );
      return;
    }

    if (!this.units.includes(unit)) {
      this.showNotification(
        'Please select a valid medicine unit from System Settings.',
        'warning'
      );
      return;
    }

    const duplicateCode = this.medicines.some(
      medicine =>
        medicine.code.toLowerCase() === code.toLowerCase() &&
        medicine.id !== this.editingId
    );

    if (duplicateCode) {
      this.showNotification(
        'A medicine with this code already exists.',
        'warning'
      );
      return;
    }

    const quantity = Math.max(
      0,
      Number(this.medicineForm.quantity) || 0
    );

    const reorderLevel = Math.max(
      0,
      Number(this.medicineForm.reorderLevel) || 0
    );

    const costPrice = Math.max(
      0,
      Number(this.medicineForm.costPrice) || 0
    );

    const margin = Math.max(
      0,
      Number(this.medicineForm.margin) || 0
    );

    const sellingPrice =
      costPrice + (costPrice * margin / 100);

    const payload = {
      code,
      name,
      category,
      unit,
      quantity,
      reorder_level: reorderLevel,
      cost_price: costPrice,
      margin,
      selling_price: sellingPrice,
      expiry_date: expiryDate,
      supplier: this.medicineForm.supplier.trim(),
      classification: this.medicineForm.classification
    };

    if (this.saving) {
      return;
    }

    this.saving = true;

    if (this.editingId !== null) {
      const id = this.editingId;

      this.api.put<ApiMedicine>(
        `storage/medicines/${id}/`,
        payload
      ).subscribe({
        next: () => {
          this.saving = false;
          this.closeForm();
          this.loadStorageData();

          this.showNotification(
            'Medicine updated successfully.',
            'success'
          );
        },
        error: error => {
          this.saving = false;

          this.showNotification(
            this.getErrorMessage(
              error,
              'Failed to update medicine.'
            ),
            'error'
          );

          console.error('Medicine update error:', error);
        }
      });

      return;
    }

    this.api.post<ApiMedicine>(
      'storage/medicines/',
      payload
    ).subscribe({
      next: response => {
        this.saving = false;
        this.selectedMedicineId = response.id;
        this.closeForm();
        this.loadStorageData();

        this.showNotification(
          'Medicine saved successfully.',
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to save medicine.'
          ),
          'error'
        );

        console.error('Medicine creation error:', error);
      }
    });
  }

  deleteMedicine(id: number): void {
    const medicine = this.medicines.find(
      item => item.id === id
    );

    if (!medicine) {
      return;
    }

    this.requestConfirmation(
      `Are you sure you want to delete ${medicine.name}?`,
      () => this.executeDeleteMedicine(id),
      'Delete Medicine',
      'Delete'
    );
  }

  private executeDeleteMedicine(id: number): void {
    if (this.saving) {
      return;
    }

    this.saving = true;

    this.api.delete<void>(
      `storage/medicines/${id}/`
    ).subscribe({
      next: () => {
        this.saving = false;

        if (this.selectedMedicineId === id) {
          this.selectedMedicineId = null;
        }

        this.loadStorageData();

        this.showNotification(
          'Medicine deleted successfully.',
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to delete medicine. It may be linked to existing stock records.'
          ),
          'error'
        );

        console.error('Medicine deletion error:', error);
      }
    });
  }

  getStockStatus(
    quantity: number,
    reorderLevel: number
  ): MedicineStatus {
    if (quantity <= 0) {
      return 'Out of Stock';
    }

    if (quantity <= reorderLevel) {
      return 'Low Stock';
    }

    return 'In Stock';
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'In Stock':
        return 'status-good';
      case 'Low Stock':
        return 'status-warning';
      case 'Out of Stock':
      case 'Expired':
        return 'status-danger';
      default:
        return '';
    }
  }

  getStockPercentage(medicine: Medicine): number {
    if (medicine.reorderLevel <= 0) {
      return 100;
    }

    const target = medicine.reorderLevel * 5;
    const percentage = (medicine.quantity / target) * 100;

    return Math.min(100, Math.max(0, percentage));
  }

  getExpiryStatus(expiryDate: string): string {
    if (!expiryDate) {
      return 'Unknown';
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    if (expiry < today) {
      return 'Expired';
    }

    const difference = expiry.getTime() - today.getTime();
    const days = Math.ceil(
      difference / (1000 * 60 * 60 * 24)
    );

    if (days <= 30) {
      return 'Expiring Soon';
    }

    if (days <= 90) {
      return 'Expiring';
    }

    return 'Good';
  }

  getExpiryStatusClass(expiryDate: string): string {
    switch (this.getExpiryStatus(expiryDate)) {
      case 'Expired':
        return 'status-danger';
      case 'Expiring Soon':
      case 'Expiring':
        return 'status-warning';
      case 'Good':
        return 'status-good';
      default:
        return '';
    }
  }

  // =========================================================
  // BIN CARD
  // =========================================================

  selectMedicine(id: number): void {
    this.selectedMedicineId = id;
  }

  get selectedMedicine(): Medicine | null {
    if (this.selectedMedicineId === null) {
      return this.medicines.length
        ? this.medicines[0]
        : null;
    }

    return this.medicines.find(
      medicine => medicine.id === this.selectedMedicineId
    ) || null;
  }

  get selectedMedicineMovements(): StockMovement[] {
    if (this.selectedMedicineId === null) {
      return [];
    }

    return this.stockMovements
      .filter(
        movement =>
          movement.medicineId === this.selectedMedicineId
      )
      .sort(
        (a, b) =>
          new Date(b.date).getTime() -
          new Date(a.date).getTime()
      );
  }

  get openingBalance(): number {
    const movements = this.stockMovements.filter(
      movement =>
        movement.medicineId === this.selectedMedicineId
    );

    const opening = movements.find(
      movement => movement.type === 'Opening'
    );

    return opening?.balance || 0;
  }

  get totalReceived(): number {
    return this.stockMovements
      .filter(
        movement =>
          movement.medicineId === this.selectedMedicineId &&
          movement.type === 'Received'
      )
      .reduce(
        (total, movement) => total + movement.quantity,
        0
      );
  }

  get totalDispensed(): number {
    return Math.abs(
      this.stockMovements
        .filter(
          movement =>
            movement.medicineId === this.selectedMedicineId &&
            movement.type === 'Dispensed'
        )
        .reduce(
          (total, movement) => total + movement.quantity,
          0
        )
    );
  }

  get currentBinBalance(): number {
    return this.selectedMedicine?.quantity || 0;
  }

  getMovementClass(type: string): string {
    switch (type) {
      case 'Received':
        return 'movement-in';
      case 'Dispensed':
        return 'movement-out';
      case 'Adjustment':
        return 'movement-adjustment';
      default:
        return 'movement-opening';
    }
  }

  // =========================================================
  // INVENTORY SUMMARY
  // =========================================================

  get totalMedicines(): number {
    return this.medicines.length;
  }

  get totalStock(): number {
    return this.medicines.reduce(
      (total, medicine) =>
        total + this.getAvailableQuantity(medicine),
      0
    );
  }

  get expiringMedicines(): Medicine[] {
    return this.medicines.filter(medicine => {
      const status = this.getExpiryStatus(medicine.expiryDate);

      return status === 'Expiring Soon' || status === 'Expiring';
    });
  }

  get expiredMedicines(): Medicine[] {
    return this.medicines.filter(
      medicine =>
        this.getExpiryStatus(medicine.expiryDate) === 'Expired'
    );
  }

  get potentialProfit(): number {
    return this.medicines.reduce(
      (total, medicine) =>
        total +
        (
          (medicine.sellingPrice - medicine.costPrice) *
          medicine.quantity
        ),
      0
    );
  }

  get totalStockValue(): number {
    return this.medicines.reduce(
      (total, medicine) =>
        total + (medicine.costPrice * medicine.quantity),
      0
    );
  }

  get totalSellingValue(): number {
    return this.medicines.reduce(
      (total, medicine) =>
        total + (medicine.sellingPrice * medicine.quantity),
      0
    );
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-TZ', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('en-TZ').format(value);
  }

  // =========================================================
  // DDA BOX
  // =========================================================

  get ddaMedicines(): Medicine[] {
    return this.medicines.filter(
      medicine => medicine.classification === 'DDA'
    );
  }

  get ordinaryMedicines(): Medicine[] {
    return this.medicines.filter(
      medicine => medicine.classification !== 'DDA'
    );
  }

  get ddaTotalUnits(): number {
    return this.ddaMedicines.reduce(
      (sum, medicine) =>
        sum + this.getAvailableQuantity(medicine),
      0
    );
  }

  get expiredDdaCount(): number {
    return this.ddaMedicines.filter(
      medicine =>
        this.getExpiryStatus(medicine.expiryDate) === 'Expired'
    ).length;
  }

  // =========================================================
  // GOODS RECEIVING
  // =========================================================

  get pendingGoodsReceipts(): GoodsReceivedBatch[] {
    return this.goodsReceivedBatches.filter(
      item => item.status === 'Pending Approval'
    );
  }

  get filteredGoodsReceipts(): GoodsReceivedBatch[] {
    const term = this.receivingSearch.trim().toLowerCase();

    return this.goodsReceivedBatches.filter(item =>
      !term ||
      item.medicineName.toLowerCase().includes(term) ||
      item.medicineCode.toLowerCase().includes(term) ||
      item.batchNumber.toLowerCase().includes(term) ||
      item.supplier.toLowerCase().includes(term) ||
      item.deliveryReference.toLowerCase().includes(term)
    );
  }

  submitGoodsReceipt(): void {
    const medicine = this.medicines.find(
      item => item.id === Number(this.receivingForm.medicineId)
    );

    const quantity = Math.floor(
      Number(this.receivingForm.quantity)
    );

    if (
      !medicine ||
      !this.receivingForm.batchNumber.trim() ||
      quantity <= 0 ||
      !this.receivingForm.expiryDate ||
      !this.receivingForm.supplier.trim()
    ) {
      this.showNotification(
        'Please complete medicine, batch number, quantity, expiry date and supplier.',
        'warning'
      );
      return;
    }

    if (
      this.getExpiryStatus(this.receivingForm.expiryDate) === 'Expired'
    ) {
      this.showNotification(
        'Expired stock cannot be received into inventory.',
        'warning'
      );
      return;
    }

    if (this.saving) {
      return;
    }

    const payload = {
      medicine: medicine.id,
      batch_number: this.receivingForm.batchNumber.trim(),
      quantity,
      expiry_date: this.receivingForm.expiryDate,
      supplier: this.receivingForm.supplier.trim(),
      delivery_reference: this.receivingForm.deliveryReference.trim()
    };

    this.saving = true;

    this.api.post<ApiGoodsReceivedBatch>(
      'storage/goods-received/',
      payload
    ).subscribe({
      next: () => {
        this.saving = false;

        this.receivingForm = {
          medicineId: medicine.id,
          batchNumber: '',
          quantity: 0,
          expiryDate: '',
          supplier: medicine.supplier,
          deliveryReference: ''
        };

        this.loadStorageData();

        this.showNotification(
          'Goods received record saved as Pending Approval. Stock has not been added to available inventory.',
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to save goods received record.'
          ),
          'error'
        );

        console.error('Goods receiving error:', error);
      }
    });
  }

  approveGoodsReceipt(receipt: GoodsReceivedBatch): void {
    if (receipt.status !== 'Pending Approval') {
      this.showNotification(
        'This goods receipt has already been processed.',
        'warning'
      );
      return;
    }

    const message =
      `Approve batch ${receipt.batchNumber} for ${receipt.medicineName}?\n\n` +
      `Quantity: ${this.formatNumber(receipt.quantity)}\n\n` +
      `The backend will record the authenticated user as approver.`;

    this.requestConfirmation(
      message,
      () => this.executeApproveGoodsReceipt(receipt),
      'Approve Goods Receipt',
      'Approve'
    );
  }

  private executeApproveGoodsReceipt(
    receipt: GoodsReceivedBatch
  ): void {
    if (this.saving) {
      return;
    }

    this.saving = true;

    this.api.post<ApiGoodsReceivedBatch>(
      `storage/goods-received/${receipt.id}/approve/`,
      {}
    ).subscribe({
      next: () => {
        this.saving = false;
        this.loadStorageData();

        this.showNotification(
          'Receipt approved successfully. Stock has been updated in inventory.',
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to approve goods receipt.'
          ),
          'error'
        );

        console.error('Goods approval error:', error);
      }
    });
  }

  rejectGoodsReceipt(receipt: GoodsReceivedBatch): void {
    if (receipt.status !== 'Pending Approval') {
      this.showNotification(
        'This goods receipt has already been processed.',
        'warning'
      );
      return;
    }

    this.requestTextInput(
      `Enter reason for rejecting batch ${receipt.batchNumber}:`,
      reason => this.executeRejectGoodsReceipt(receipt, reason),
      'Reject Goods Receipt',
      'Rejection Reason'
    );
  }

  private executeRejectGoodsReceipt(
    receipt: GoodsReceivedBatch,
    reason: string
  ): void {
    if (!reason.trim()) {
      this.showNotification(
        'Please enter a rejection reason.',
        'warning'
      );
      return;
    }

    if (this.saving) {
      return;
    }

    this.saving = true;

    this.api.post<ApiGoodsReceivedBatch>(
      `storage/goods-received/${receipt.id}/reject/`,
      {
        reason: reason.trim(),
        rejection_reason: reason.trim()
      }
    ).subscribe({
      next: () => {
        this.saving = false;
        this.loadStorageData();

        this.showNotification(
          'Goods receipt rejected successfully.',
          'success'
        );
      },
      error: error => {
        this.saving = false;

        this.showNotification(
          this.getErrorMessage(
            error,
            'Failed to reject goods receipt.'
          ),
          'error'
        );

        console.error('Goods rejection error:', error);
      }
    });
  }

  printGoodsReceivedReport(): void {
    window.print();
  }

  getAvailableQuantity(medicine: Medicine): number {
    return this.getExpiryStatus(medicine.expiryDate) === 'Expired'
      ? 0
      : medicine.quantity;
  }

  getEffectiveStockStatus(medicine: Medicine): string {
    return this.getExpiryStatus(medicine.expiryDate) === 'Expired'
      ? 'Expired'
      : medicine.status;
  }

  private getToday(): string {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
