import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

type StorageSubModule =
  | 'inventory'
  | 'stock-levels'
  | 'bin-card'
  | 'expiry'
  | 'pricing';

type MedicineStatus =
  | 'In Stock'
  | 'Low Stock'
  | 'Out of Stock';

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

@Component({
  selector: 'app-storage',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './storage.html',
  styleUrl: './storage.css'
})
export class Storage {

  // =========================================================
  // SUB MODULE
  // =========================================================

  activeSubModule: StorageSubModule = 'inventory';

  // =========================================================
  // SEARCH / FILTER
  // =========================================================

  searchTerm = '';

  selectedCategory = 'All';

  stockFilter:
    | 'All'
    | 'In Stock'
    | 'Low Stock'
    | 'Out of Stock' = 'All';

  expiryFilter:
    | 'All'
    | 'Expired'
    | 'Expiring Soon'
    | 'Expiring'
    | 'Good' = 'All';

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
    supplier: ''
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
      quantity: 120,
      reorderLevel: 20,
      costPrice: 5000,
      margin: 20,
      sellingPrice: 6000,
      expiryDate: '2027-08-20',
      supplier: 'MedSupply Ltd',
      status: 'In Stock'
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
      status: 'In Stock'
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
      status: 'Low Stock'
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
      status: 'Out of Stock'
    }
  ];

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
  }

  // =========================================================
  // SUB MODULE NAVIGATION
  // =========================================================

  setSubModule(module: StorageSubModule): void {
    this.activeSubModule = module;
  }

  // =========================================================
  // SELECT MEDICINE
  // =========================================================

  selectMedicine(id: number): void {
    this.selectedMedicineId = id;
  }

  // =========================================================
  // SELECTED MEDICINE
  // =========================================================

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
  // PRICE CALCULATION
  // =========================================================

  calculateSellingPrice(): void {

    const cost =
      Number(this.medicineForm.costPrice) || 0;

    const margin =
      Number(this.medicineForm.margin) || 0;

    this.medicineForm.sellingPrice =
      cost + (cost * margin / 100);
  }

  // =========================================================
  // FILTERED MEDICINES
  // =========================================================

  get filteredMedicines(): Medicine[] {

    const search =
      this.searchTerm
        .trim()
        .toLowerCase();

    return this.medicines.filter(
      medicine => {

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
      }
    );
  }

  // =========================================================
  // STOCK LEVELS
  // =========================================================

  get stockLevelMedicines(): Medicine[] {

    return this.medicines.filter(
      medicine => {

        if (this.stockFilter === 'All') {
          return true;
        }

        return medicine.status === this.stockFilter;
      }
    );
  }

  // =========================================================
  // EXPIRY MEDICINES
  // =========================================================

  get expiryMedicines(): Medicine[] {

    return this.medicines.filter(
      medicine => {

        if (this.expiryFilter === 'All') {
          return true;
        }

        return (
          this.getExpiryStatus(
            medicine.expiryDate
          ) === this.expiryFilter
        );
      }
    );
  }

  // =========================================================
  // OPEN ADD FORM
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
      supplier: ''
    };

    this.calculateSellingPrice();

    this.showForm = true;
  }

  // =========================================================
  // EDIT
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
      supplier: medicine.supplier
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
  // SAVE
  // =========================================================

  saveMedicine(): void {

    const code =
      this.medicineForm.code.trim();

    const name =
      this.medicineForm.name.trim();

    const category =
      this.medicineForm.category;

    const expiryDate =
      this.medicineForm.expiryDate;

    if (
      !code ||
      !name ||
      !category ||
      !expiryDate
    ) {
      alert(
        'Please fill all required fields.'
      );

      return;
    }

    const quantity =
      Math.max(
        0,
        Number(this.medicineForm.quantity) || 0
      );

    const reorderLevel =
      Math.max(
        0,
        Number(this.medicineForm.reorderLevel) || 0
      );

    const costPrice =
      Math.max(
        0,
        Number(this.medicineForm.costPrice) || 0
      );

    const margin =
      Math.max(
        0,
        Number(this.medicineForm.margin) || 0
      );

    const sellingPrice =
      costPrice +
      (costPrice * margin / 100);

    const supplier =
      this.medicineForm.supplier.trim();

    const unit =
      this.medicineForm.unit || 'Box';

    const status =
      this.getStockStatus(
        quantity,
        reorderLevel
      );

    // UPDATE
    if (this.editingId !== null) {

      const index =
        this.medicines.findIndex(
          medicine =>
            medicine.id === this.editingId
        );

      if (index === -1) {
        alert(
          'Medicine could not be found.'
        );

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
        status
      };

    }

    // ADD
    else {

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
        status
      };

      this.medicines.unshift(
        newMedicine
      );

      this.selectedMedicineId =
        newMedicine.id;
    }

    this.closeForm();
  }

  // =========================================================
  // DELETE
  // =========================================================

  deleteMedicine(id: number): void {

    const medicine =
      this.medicines.find(
        item => item.id === id
      );

    if (!medicine) {
      return;
    }

    const confirmed =
      confirm(
        `Are you sure you want to delete ${medicine.name}?`
      );

    if (!confirmed) {
      return;
    }

    this.medicines =
      this.medicines.filter(
        item => item.id !== id
      );

    if (this.selectedMedicineId === id) {

      this.selectedMedicineId =
        this.medicines.length
          ? this.medicines[0].id
          : null;
    }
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

  // =========================================================
  // STOCK STATUS CLASS
  // =========================================================

  getStatusClass(status: string): string {

    switch (status) {

      case 'In Stock':
        return 'status-good';

      case 'Low Stock':
        return 'status-warning';

      case 'Out of Stock':
        return 'status-danger';

      default:
        return '';
    }
  }

  // =========================================================
  // STOCK PROGRESS
  // =========================================================

  getStockPercentage(
    medicine: Medicine
  ): number {

    if (medicine.reorderLevel <= 0) {
      return 100;
    }

    const target =
      medicine.reorderLevel * 5;

    const percentage =
      (medicine.quantity / target) * 100;

    return Math.min(
      100,
      Math.max(0, percentage)
    );
  }

  // =========================================================
  // EXPIRY STATUS
  // =========================================================

  getExpiryStatus(
    expiryDate: string
  ): string {

    if (!expiryDate) {
      return 'Unknown';
    }

    const today =
      new Date();

    today.setHours(
      0, 0, 0, 0
    );

    const expiry =
      new Date(expiryDate);

    expiry.setHours(
      0, 0, 0, 0
    );

    if (expiry < today) {
      return 'Expired';
    }

    const difference =
      expiry.getTime() -
      today.getTime();

    const days =
      Math.ceil(
        difference /
        (1000 * 60 * 60 * 24)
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

  getExpiryStatusClass(
    expiryDate: string
  ): string {

    switch (
      this.getExpiryStatus(expiryDate)
    ) {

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
  // BIN CARD MOVEMENTS
  // =========================================================

  get selectedMedicineMovements(): StockMovement[] {

    if (this.selectedMedicineId === null) {
      return [];
    }

    return this.stockMovements
      .filter(
        movement =>
          movement.medicineId ===
          this.selectedMedicineId
      )
      .sort(
        (a, b) =>
          new Date(b.date).getTime() -
          new Date(a.date).getTime()
      );
  }

  // =========================================================
  // BIN CARD OPENING BALANCE
  // =========================================================

  get openingBalance(): number {

    const movements =
      this.stockMovements.filter(
        movement =>
          movement.medicineId ===
          this.selectedMedicineId
      );

    const opening =
      movements.find(
        movement =>
          movement.type === 'Opening'
      );

    return opening?.balance || 0;
  }

  // =========================================================
  // BIN CARD RECEIVED
  // =========================================================

  get totalReceived(): number {

    return this.stockMovements
      .filter(
        movement =>
          movement.medicineId ===
            this.selectedMedicineId &&
          movement.type === 'Received'
      )
      .reduce(
        (total, movement) =>
          total + movement.quantity,
        0
      );
  }

  // =========================================================
  // BIN CARD DISPENSED
  // =========================================================

  get totalDispensed(): number {

    return Math.abs(
      this.stockMovements
        .filter(
          movement =>
            movement.medicineId ===
              this.selectedMedicineId &&
            movement.type === 'Dispensed'
        )
        .reduce(
          (total, movement) =>
            total + movement.quantity,
          0
        )
    );
  }

  // =========================================================
  // CURRENT BALANCE
  // =========================================================

  get currentBinBalance(): number {

    return this.selectedMedicine?.quantity || 0;
  }

  // =========================================================
  // MOVEMENT CLASS
  // =========================================================

  getMovementClass(
    type: string
  ): string {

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
  // TOTAL MEDICINES
  // =========================================================

  get totalMedicines(): number {
    return this.medicines.length;
  }

  // =========================================================
  // TOTAL STOCK
  // =========================================================

  get totalStock(): number {

    return this.medicines.reduce(
      (total, medicine) =>
        total + medicine.quantity,
      0
    );
  }

  // =========================================================
  // LOW STOCK
  // =========================================================

  get lowStockCount(): number {

    return this.medicines.filter(
      medicine =>
        medicine.status === 'Low Stock'
    ).length;
  }

  // =========================================================
  // OUT OF STOCK
  // =========================================================

  get outOfStockCount(): number {

    return this.medicines.filter(
      medicine =>
        medicine.status === 'Out of Stock'
    ).length;
  }

  // =========================================================
  // EXPIRING
  // =========================================================

  get expiringMedicines(): Medicine[] {

    return this.medicines.filter(
      medicine => {

        const status =
          this.getExpiryStatus(
            medicine.expiryDate
          );

        return (
          status === 'Expiring Soon' ||
          status === 'Expiring'
        );
      }
    );
  }

  // =========================================================
  // EXPIRED
  // =========================================================

  get expiredMedicines(): Medicine[] {

    return this.medicines.filter(
      medicine =>
        this.getExpiryStatus(
          medicine.expiryDate
        ) === 'Expired'
    );
  }

  // =========================================================
  // POTENTIAL PROFIT
  // =========================================================

  get potentialProfit(): number {

    return this.medicines.reduce(
      (total, medicine) =>
        total +
        (
          (medicine.sellingPrice -
            medicine.costPrice) *
          medicine.quantity
        ),
      0
    );
  }

  // =========================================================
  // TOTAL STOCK VALUE
  // =========================================================

  get totalStockValue(): number {

    return this.medicines.reduce(
      (total, medicine) =>
        total +
        (
          medicine.costPrice *
          medicine.quantity
        ),
      0
    );
  }

  // =========================================================
  // TOTAL SELLING VALUE
  // =========================================================

  get totalSellingValue(): number {

    return this.medicines.reduce(
      (total, medicine) =>
        total +
        (
          medicine.sellingPrice *
          medicine.quantity
        ),
      0
    );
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
}