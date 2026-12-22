
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TopbarComponent } from '../../shared/components/topbar/topbar';
import { AuthService } from '../../core/services/auth.service';

type StorageSubModule =
  | 'inventory'
  | 'stock-levels'
  | 'stock-taking'
  | 'bin-card'
  | 'expiry'
  | 'pricing'
  | 'dda-box'
  | 'receiving';

type MedicineStatus =
  | 'In Stock'
  | 'Low Stock'
  | 'Out of Stock';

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
export class Storage {

  // =========================================================
  // AUTHENTICATION
  // =========================================================

  private readonly authService = inject(AuthService);

  get username(): string {
    const user = this.authService.user();
    return user?.username || 'System User';
  }

  get role(): string {
    const user = this.authService.user();
    return user?.role?.name || 'Administrator';
  }

  // =========================================================
  // SUB MODULE
  // =========================================================

  activeSubModule: StorageSubModule = 'inventory';

  // =========================================================
  // GOODS RECEIVING AND DDA CONTROLS
  // =========================================================

  receivingSearch = '';

  approvalCredentials: Record<
    number,
    { username: string; password: string }
  > = {};

  receivingForm = {
    medicineId: 1,
    batchNumber: '',
    quantity: 0,
    expiryDate: '',
    supplier: '',
    deliveryReference: ''
  };

  goodsReceivedBatches: GoodsReceivedBatch[] = [];

  setSubModule(module: StorageSubModule): void {
    this.activeSubModule = module;
  }

  // =========================================================
  // INVENTORY SEARCH AND FILTERS
  // =========================================================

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

  // =========================================================
  // STOCK TAKING SEARCH AND FILTERS
  // =========================================================

  stockSearchTerm = '';
  stockSelectedCategory = 'All';
  selectedStatus: 'All' | StockStatus = 'All';

  // =========================================================
  // FORM
  // =========================================================

  showForm = false;
  editingId: number | null = null;

  medicineForm = {
    code: '',
    name: '',
    category: '',
    unit: 'Box',
    quantity: 0,
    reorderLevel: 10,
    costPrice: 0,
    margin: 20,
    sellingPrice: 0,
    expiryDate: '',
    supplier: '',
    classification: 'Ordinary' as 'Ordinary' | 'DDA'
  };

  // =========================================================
  // MAIN INVENTORY
  // =========================================================

  medicines: Medicine[] = [
    {
      id: 1,
      code: 'PCM-500',
      name: 'Paracetamol 500mg',
      category: 'Analgesics',
      unit: 'Box',
      quantity: 120,
      reorderLevel: 20,
      costPrice: 5000,
      margin: 20,
      sellingPrice: 6000,
      expiryDate: '2027-08-20',
      supplier: 'MedSupply Ltd',
      status: 'In Stock',
      classification: 'Ordinary'
    },
    {
      id: 2,
      code: 'AMX-500',
      name: 'Amoxicillin 500mg',
      category: 'Antibiotics',
      unit: 'Box',
      quantity: 45,
      reorderLevel: 20,
      costPrice: 8000,
      margin: 25,
      sellingPrice: 10000,
      expiryDate: '2027-05-15',
      supplier: 'Pharma Tanzania',
      status: 'In Stock',
      classification: 'Ordinary'
    },
    {
      id: 3,
      code: 'IBU-400',
      name: 'Ibuprofen 400mg',
      category: 'Analgesics',
      unit: 'Box',
      quantity: 12,
      reorderLevel: 15,
      costPrice: 6000,
      margin: 20,
      sellingPrice: 7200,
      expiryDate: '2026-12-10',
      supplier: 'MedSupply Ltd',
      status: 'Low Stock',
      classification: 'Ordinary'
    },
    {
      id: 4,
      code: 'ORS-001',
      name: 'Oral Rehydration Salts',
      category: 'Other',
      unit: 'Piece',
      quantity: 0,
      reorderLevel: 20,
      costPrice: 500,
      margin: 30,
      sellingPrice: 650,
      expiryDate: '2027-10-01',
      supplier: 'HealthCare Supplies',
      status: 'Out of Stock',
      classification: 'Ordinary'
    }
  ];

  // =========================================================
  // STOCK TAKING DATA
  // =========================================================

  stockTakingItems: StockTakingItem[] = [];

  // =========================================================
  // CATEGORIES
  // =========================================================

  categories: string[] = [
    'Analgesics',
    'Antibiotics',
    'Antimalarials',
    'Antihistamines',
    'Vitamins',
    'Other'
  ];

  get stockCategories(): string[] {
    return [...new Set(this.medicines.map(item => item.category))];
  }

  // =========================================================
  // UNITS
  // =========================================================

  units: string[] = [
    'Box',
    'Bottle',
    'Piece',
    'Pack',
    'Strip',
    'Tablet',
    'Capsule',
    'Tube',
    'Vial'
  ];

  // =========================================================
  // BIN CARD
  // =========================================================

  selectedMedicineId: number | null = 1;

  stockMovements: StockMovement[] = [
    {
      id: 1,
      medicineId: 1,
      date: '2026-08-01',
      reference: 'OPEN-001',
      type: 'Opening',
      quantity: 100,
      balance: 100,
      remarks: 'Opening balance'
    },
    {
      id: 2,
      medicineId: 1,
      date: '2026-08-05',
      reference: 'GRN-001',
      type: 'Received',
      quantity: 50,
      balance: 150,
      remarks: 'Goods received'
    },
    {
      id: 3,
      medicineId: 1,
      date: '2026-08-10',
      reference: 'SALE-014',
      type: 'Dispensed',
      quantity: -20,
      balance: 130,
      remarks: 'Dispensed to customers'
    },
    {
      id: 4,
      medicineId: 1,
      date: '2026-08-18',
      reference: 'SALE-029',
      type: 'Dispensed',
      quantity: -10,
      balance: 120,
      remarks: 'POS dispensing'
    }
  ];

  // =========================================================
  // CONSTRUCTOR
  // =========================================================

  constructor() {
    this.calculateSellingPrice();
    this.syncStockTakingItems();
  }

  // =========================================================
  // SYNC INVENTORY WITH STOCK TAKING
  // =========================================================

  private syncStockTakingItems(): void {
    const existingItems = new Map(
      this.stockTakingItems.map(item => [item.medicineId, item])
    );

    this.stockTakingItems = this.medicines.map(medicine => {
      const existing = existingItems.get(medicine.id);

      if (existing) {
        existing.code = medicine.code;
        existing.name = medicine.name;
        existing.category = medicine.category;
        existing.unit = medicine.unit;
        existing.systemStock = medicine.quantity;

        if (
          existing.physicalStock !== null &&
          existing.status !== 'Adjusted'
        ) {
          existing.variance =
            existing.physicalStock - medicine.quantity;

          existing.status = this.calculateStockStatus(
            existing.variance
          );
        }

        return existing;
      }

      return {
        id: medicine.id,
        medicineId: medicine.id,
        code: medicine.code,
        name: medicine.name,
        category: medicine.category,
        unit: medicine.unit,
        systemStock: medicine.quantity,
        physicalStock: null,
        variance: 0,
        status: 'Not Counted' as StockStatus,
        lastCounted: 'Not counted'
      };
    });
  }

  // =========================================================
  // STOCK TAKING FILTERED ITEMS
  // =========================================================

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

  // =========================================================
  // STOCK TAKING SUMMARY
  // =========================================================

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

  // =========================================================
  // UPDATE PHYSICAL STOCK
  // =========================================================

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

  // =========================================================
  // CALCULATE VARIANCE
  // =========================================================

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

    item.variance =
      item.physicalStock - item.systemStock;

    item.status = this.calculateStockStatus(item.variance);
  }

  private calculateStockStatus(variance: number): StockStatus {
    if (variance === 0) {
      return 'Matched';
    }

    if (variance < 0) {
      return 'Shortage';
    }

    return 'Overage';
  }

  // =========================================================
  // SAVE STOCK TAKING
  // =========================================================

  saveStockTaking(): void {
    const counted = this.stockTakingItems.filter(
      item => item.physicalStock !== null
    );

    if (counted.length === 0) {
      alert('Please enter physical stock for at least one medicine.');
      return;
    }

    const today = this.getToday();

    counted.forEach(item => {
      item.lastCounted = today;
    });

    alert(
      `Stock taking saved successfully.\n\n${counted.length} medicine(s) counted.`
    );
  }

  // =========================================================
  // APPLY ALL STOCK ADJUSTMENTS
  // =========================================================

  applyStockAdjustment(): void {
    const itemsToAdjust = this.stockTakingItems.filter(
      item =>
        item.physicalStock !== null &&
        item.status !== 'Adjusted'
    );

    if (itemsToAdjust.length === 0) {
      alert(
        'There are no counted items waiting for stock adjustment.'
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

    if (!confirm(message)) {
      return;
    }

    const today = this.getToday();

    itemsToAdjust.forEach(item => {
      this.applyAdjustmentToMedicine(item, today);
    });

    alert(
      `Stock adjustment completed successfully.\n\n${itemsToAdjust.length} medicine(s) adjusted.`
    );
  }

  // =========================================================
  // ADJUST SINGLE ITEM
  // =========================================================

  adjustSingleItem(item: StockTakingItem): void {
    if (item.physicalStock === null) {
      alert('Please enter physical stock before adjustment.');
      return;
    }

    const confirmed = confirm(
      `Adjust stock for ${item.name}?\n\n` +
      `System Stock: ${this.formatNumber(item.systemStock)}\n` +
      `Physical Stock: ${this.formatNumber(item.physicalStock)}\n\n` +
      `The Inventory stock will be changed to ${this.formatNumber(item.physicalStock)}.`
    );

    if (!confirmed) {
      return;
    }

    this.applyAdjustmentToMedicine(item, this.getToday());

    alert(`${item.name} stock adjusted successfully.`);
  }

  // =========================================================
  // APPLY ADJUSTMENT TO MAIN INVENTORY
  // =========================================================

  private applyAdjustmentToMedicine(
    item: StockTakingItem,
    today: string
  ): void {
    if (item.physicalStock === null) {
      return;
    }

    const medicine = this.medicines.find(
      medicine => medicine.id === item.medicineId
    );

    if (!medicine) {
      return;
    }

    const oldQuantity = medicine.quantity;
    const newQuantity = item.physicalStock;
    const difference = newQuantity - oldQuantity;

    medicine.quantity = newQuantity;

    medicine.status = this.getStockStatus(
      medicine.quantity,
      medicine.reorderLevel
    );

    item.systemStock = newQuantity;
    item.variance = 0;
    item.status = 'Adjusted';
    item.lastCounted = today;

    if (difference !== 0) {
      this.stockMovements.push({
        id: Date.now() + Math.floor(Math.random() * 10000),
        medicineId: medicine.id,
        date: today,
        reference: `ADJ-${medicine.id}-${Date.now()}`,
        type: 'Adjustment',
        quantity: difference,
        balance: newQuantity,
        remarks: 'Stock Taking adjustment'
      });
    }
  }

  // =========================================================
  // RESET STOCK COUNT
  // =========================================================

  resetCount(): void {
    const confirmed = confirm(
      'Are you sure you want to reset all physical counts?'
    );

    if (!confirmed) {
      return;
    }

    this.stockTakingItems.forEach(item => {
      item.physicalStock = null;
      item.variance = 0;
      item.status = 'Not Counted';
      item.lastCounted = 'Not counted';
    });
  }

  // =========================================================
  // CLEAR STOCK TAKING FILTERS
  // =========================================================

  clearStockFilters(): void {
    this.stockSearchTerm = '';
    this.stockSelectedCategory = 'All';
    this.selectedStatus = 'All';
  }

  // =========================================================
  // STOCK TAKING STATUS CLASS
  // =========================================================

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

  // =========================================================
  // VARIANCE CLASS
  // =========================================================

  getVarianceClass(variance: number): string {
    if (variance === 0) {
      return 'variance-zero';
    }

    if (variance < 0) {
      return 'variance-negative';
    }

    return 'variance-positive';
  }

  // =========================================================
  // INVENTORY SEARCH AND FILTER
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

  // =========================================================
  // STOCK LEVELS
  // =========================================================

  get stockLevelMedicines(): Medicine[] {
    return this.medicines.filter(medicine => {
      if (this.stockFilter === 'All') {
        return true;
      }

      return this.getEffectiveStockStatus(medicine) === this.stockFilter;
    });
  }

  // =========================================================
  // STOCK LEVEL SUMMARY
  // =========================================================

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

  // =========================================================
  // EXPIRY MEDICINES
  // =========================================================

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

  // =========================================================
  // EXPIRY SUMMARY
  // =========================================================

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
  // ADD MEDICINE FORM
  // =========================================================

  openAddForm(): void {
    this.editingId = null;

    this.medicineForm = {
      code: '',
      name: '',
      category: '',
      unit: 'Box',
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
  }

  // =========================================================
  // EDIT MEDICINE
  // =========================================================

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
  }

  // =========================================================
  // CLOSE FORM
  // =========================================================

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  // =========================================================
  // PRICE CALCULATION
  // =========================================================

  calculateSellingPrice(): void {
    const cost = Number(this.medicineForm.costPrice) || 0;
    const margin = Number(this.medicineForm.margin) || 0;

    this.medicineForm.sellingPrice =
      cost + (cost * margin / 100);
  }

  // =========================================================
  // SAVE MEDICINE
  // =========================================================

  saveMedicine(): void {
    const code = this.medicineForm.code.trim();
    const name = this.medicineForm.name.trim();
    const category = this.medicineForm.category;
    const expiryDate = this.medicineForm.expiryDate;

    if (!code || !name || !category || !expiryDate) {
      alert('Please fill all required fields.');
      return;
    }

    const duplicateCode = this.medicines.some(
      medicine =>
        medicine.code.toLowerCase() === code.toLowerCase() &&
        medicine.id !== this.editingId
    );

    if (duplicateCode) {
      alert('A medicine with this code already exists.');
      return;
    }

    const quantity =
      Math.max(0, Number(this.medicineForm.quantity) || 0);

    const reorderLevel =
      Math.max(0, Number(this.medicineForm.reorderLevel) || 0);

    const costPrice =
      Math.max(0, Number(this.medicineForm.costPrice) || 0);

    const margin =
      Math.max(0, Number(this.medicineForm.margin) || 0);

    const sellingPrice =
      costPrice + (costPrice * margin / 100);

    const supplier = this.medicineForm.supplier.trim();
    const unit = this.medicineForm.unit || 'Box';

    const status = this.getStockStatus(quantity, reorderLevel);

    if (this.editingId !== null) {
      const index = this.medicines.findIndex(
        medicine => medicine.id === this.editingId
      );

      if (index === -1) {
        alert('Medicine could not be found.');
        return;
      }

      this.medicines[index] = {
        id: this.editingId,
        code,
        name,
        category,
        unit,
        quantity,
        reorderLevel,
        costPrice,
        margin,
        sellingPrice,
        expiryDate,
        supplier,
        status,
        classification: this.medicineForm.classification
      };
    } else {
      const newMedicine: Medicine = {
        id: Date.now(),
        code,
        name,
        category,
        unit,
        quantity,
        reorderLevel,
        costPrice,
        margin,
        sellingPrice,
        expiryDate,
        supplier,
        status,
        classification: this.medicineForm.classification
      };

      this.medicines.unshift(newMedicine);
      this.selectedMedicineId = newMedicine.id;
    }

    this.syncStockTakingItems();
    this.closeForm();
  }

  // =========================================================
  // DELETE MEDICINE
  // =========================================================

  deleteMedicine(id: number): void {
    const medicine = this.medicines.find(item => item.id === id);

    if (!medicine) {
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete ${medicine.name}?`
    );

    if (!confirmed) {
      return;
    }

    this.medicines = this.medicines.filter(
      item => item.id !== id
    );

    this.stockTakingItems = this.stockTakingItems.filter(
      item => item.medicineId !== id
    );

    this.stockMovements = this.stockMovements.filter(
      movement => movement.medicineId !== id
    );

    if (this.selectedMedicineId === id) {
      this.selectedMedicineId =
        this.medicines.length
          ? this.medicines[0].id
          : null;
    }

    this.syncStockTakingItems();
  }

  // =========================================================
  // STOCK STATUS
  // =========================================================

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

  // =========================================================
  // STOCK PROGRESS
  // =========================================================

  getStockPercentage(medicine: Medicine): number {
    if (medicine.reorderLevel <= 0) {
      return 100;
    }

    const target = medicine.reorderLevel * 5;
    const percentage = (medicine.quantity / target) * 100;

    return Math.min(100, Math.max(0, percentage));
  }

  // =========================================================
  // EXPIRY STATUS
  // =========================================================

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

    const difference =
      expiry.getTime() - today.getTime();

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

  // =========================================================
  // EXPIRY CLASS
  // =========================================================

  getExpiryStatusClass(expiryDate: string): string {
    switch (this.getExpiryStatus(expiryDate)) {
      case 'Expired':
        return 'status-danger';

      case 'Expiring Soon':
        return 'status-warning';

      case 'Expiring':
        return 'status-warning';

      case 'Good':
        return 'status-good';

      default:
        return '';
    }
  }

  // =========================================================
  // BIN CARD SELECTED MEDICINE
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

  // =========================================================
  // BIN CARD MOVEMENTS
  // =========================================================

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
      (total, medicine) => total + this.getAvailableQuantity(medicine),
      0
    );
  }

  get expiringMedicines(): Medicine[] {
    return this.medicines.filter(medicine => {
      const status = this.getExpiryStatus(medicine.expiryDate);

      return (
        status === 'Expiring Soon' ||
        status === 'Expiring'
      );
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

  // =========================================================
  // FORMAT CURRENCY
  // =========================================================

  formatCurrency(value: number): string {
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
      (sum, medicine) => sum + this.getAvailableQuantity(medicine),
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
  // GOODS RECEIVING AND APPROVAL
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

    const quantity = Math.floor(Number(this.receivingForm.quantity));

    if (
      !medicine ||
      !this.receivingForm.batchNumber.trim() ||
      quantity <= 0 ||
      !this.receivingForm.expiryDate ||
      !this.receivingForm.supplier.trim()
    ) {
      alert(
        'Please complete medicine, batch number, quantity, expiry date and supplier.'
      );
      return;
    }

    if (
      this.getExpiryStatus(this.receivingForm.expiryDate) === 'Expired'
    ) {
      alert('Expired stock cannot be received into inventory.');
      return;
    }

    const receipt: GoodsReceivedBatch = {
      id: Date.now(),
      medicineId: medicine.id,
      medicineName: medicine.name,
      medicineCode: medicine.code,
      batchNumber: this.receivingForm.batchNumber.trim(),
      quantity,
      expiryDate: this.receivingForm.expiryDate,
      supplier: this.receivingForm.supplier.trim(),
      deliveryReference: this.receivingForm.deliveryReference.trim(),
      receivedBy: this.username,
      receivedAt: new Date().toISOString(),
      status: 'Pending Approval'
    };

    this.goodsReceivedBatches.unshift(receipt);

    this.approvalCredentials[receipt.id] = {
      username: '',
      password: ''
    };

    this.receivingForm = {
      medicineId: medicine.id,
      batchNumber: '',
      quantity: 0,
      expiryDate: '',
      supplier: medicine.supplier,
      deliveryReference: ''
    };

    alert(
      'Goods received record saved as Pending Approval. Stock has not been added to available inventory.'
    );
  }

  approveGoodsReceipt(receipt: GoodsReceivedBatch): void {
    const credentials = this.approvalCredentials[receipt.id];

    if (
      !credentials?.username?.trim() ||
      !credentials?.password
    ) {
      alert('Enter the approver username and password.');
      return;
    }

    // UI demonstration only:
    // Real credential verification must be performed by the backend.

    const medicine = this.medicines.find(
      item => item.id === receipt.medicineId
    );

    if (!medicine) {
      alert('Medicine record was not found.');
      return;
    }

    if (
      this.getExpiryStatus(receipt.expiryDate) === 'Expired'
    ) {
      alert(
        'This batch has expired and cannot be approved into available stock.'
      );
      return;
    }

    receipt.status = 'Approved';
    receipt.approvedBy = credentials.username.trim();
    receipt.approvedAt = new Date().toISOString();

    medicine.quantity += receipt.quantity;

    medicine.expiryDate =
      medicine.expiryDate && medicine.expiryDate < receipt.expiryDate
        ? medicine.expiryDate
        : receipt.expiryDate;

    medicine.supplier = receipt.supplier;

    medicine.status = this.getStockStatus(
      medicine.quantity,
      medicine.reorderLevel
    );

    this.stockMovements.push({
      id: Date.now(),
      medicineId: medicine.id,
      date: this.getToday(),
      reference: receipt.deliveryReference || `GRN-${receipt.id}`,
      type: 'Received',
      quantity: receipt.quantity,
      balance: medicine.quantity,
      remarks: `Approved batch ${receipt.batchNumber}`
    });

    delete this.approvalCredentials[receipt.id];

    this.syncStockTakingItems();

    alert('Receipt approved and quantity added to inventory.');
  }

  rejectGoodsReceipt(receipt: GoodsReceivedBatch): void {
    const reason = prompt(
      'Enter reason for rejecting this goods receipt:'
    );

    if (!reason?.trim()) {
      return;
    }

    receipt.status = 'Rejected';
    receipt.rejectionReason = reason.trim();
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

  // =========================================================
  // TODAY
  // =========================================================

  private getToday(): string {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
