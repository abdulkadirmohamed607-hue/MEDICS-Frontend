import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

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
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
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

  /* =========================================================
     SEARCH & FILTER
     ========================================================= */

  searchTerm = '';
  selectedCategory = 'All';

  /* =========================================================
     FORM
     ========================================================= */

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

  /* =========================================================
     MEDICINES
     ========================================================= */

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

  /* =========================================================
     CATEGORIES
     ========================================================= */

  categories = [
    'Analgesics',
    'Antibiotics',
    'Antimalarials',
    'Antihistamines',
    'Vitamins',
    'Other'
  ];

  /* =========================================================
     UNITS
     ========================================================= */

  units = [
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

  /* =========================================================
     CONSTRUCTOR
     ========================================================= */

  constructor() {
    this.calculateSellingPrice();
  }

  /* =========================================================
     CALCULATE SELLING PRICE
     ========================================================= */

  calculateSellingPrice(): void {

    const cost = Number(this.medicineForm.costPrice) || 0;
    const margin = Number(this.medicineForm.margin) || 0;

    this.medicineForm.sellingPrice =
      cost + (cost * margin / 100);
  }

  /* =========================================================
     GET FILTERED MEDICINES
     ========================================================= */

  get filteredMedicines(): Medicine[] {

    const search = this.searchTerm.trim().toLowerCase();

    return this.medicines.filter(medicine => {

      const matchesSearch =
        !search ||
        medicine.name.toLowerCase().includes(search) ||
        medicine.code.toLowerCase().includes(search) ||
        medicine.category.toLowerCase().includes(search);

      const matchesCategory =
        this.selectedCategory === 'All' ||
        medicine.category === this.selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }

  /* =========================================================
     OPEN ADD FORM
     ========================================================= */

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

  /* =========================================================
     EDIT MEDICINE
     ========================================================= */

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

  /* =========================================================
     CLOSE FORM
     ========================================================= */

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  /* =========================================================
     SAVE MEDICINE
     ========================================================= */

  saveMedicine(): void {

    if (
      !this.medicineForm.code.trim() ||
      !this.medicineForm.name.trim() ||
      !this.medicineForm.category ||
      !this.medicineForm.expiryDate
    ) {
      alert('Please fill all required fields.');
      return;
    }

    this.calculateSellingPrice();

    const quantity =
      Number(this.medicineForm.quantity) || 0;

    const reorderLevel =
      Number(this.medicineForm.reorderLevel) || 0;

    const status = this.getStockStatus(
      quantity,
      reorderLevel
    );

    if (this.editingId !== null) {

      const index = this.medicines.findIndex(
        medicine => medicine.id === this.editingId
      );

      if (index !== -1) {

        this.medicines[index] = {
          id: this.editingId,
          code: this.medicineForm.code.trim(),
          name: this.medicineForm.name.trim(),
          category: this.medicineForm.category,
          unit: this.medicineForm.unit,
          quantity,
          reorderLevel,
          costPrice: Number(this.medicineForm.costPrice) || 0,
          margin: Number(this.medicineForm.margin) || 0,
          sellingPrice: Number(this.medicineForm.sellingPrice) || 0,
          expiryDate: this.medicineForm.expiryDate,
          supplier: this.medicineForm.supplier.trim(),
          status
        };
      }

    } else {

      const newMedicine: Medicine = {

        id: Date.now(),

        code: this.medicineForm.code.trim(),

        name: this.medicineForm.name.trim(),

        category: this.medicineForm.category,

        unit: this.medicineForm.unit,

        quantity,

        reorderLevel,

        costPrice:
          Number(this.medicineForm.costPrice) || 0,

        margin:
          Number(this.medicineForm.margin) || 0,

        sellingPrice:
          Number(this.medicineForm.sellingPrice) || 0,

        expiryDate:
          this.medicineForm.expiryDate,

        supplier:
          this.medicineForm.supplier.trim(),

        status
      };

      this.medicines.unshift(newMedicine);
    }

    this.closeForm();
  }

  /* =========================================================
     DELETE MEDICINE
     ========================================================= */

  deleteMedicine(id: number): void {

    const medicine =
      this.medicines.find(item => item.id === id);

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
      this.medicines.filter(item => item.id !== id);
  }

  /* =========================================================
     STOCK STATUS
     ========================================================= */

  getStockStatus(
    quantity: number,
    reorderLevel: number
  ): 'In Stock' | 'Low Stock' | 'Out of Stock' {

    if (quantity <= 0) {
      return 'Out of Stock';
    }

    if (quantity <= reorderLevel) {
      return 'Low Stock';
    }

    return 'In Stock';
  }

  /* =========================================================
     STATUS CLASS
     ========================================================= */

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

  /* =========================================================
     TOTAL MEDICINES
     ========================================================= */

  get totalMedicines(): number {
    return this.medicines.length;
  }

  /* =========================================================
     TOTAL STOCK
     ========================================================= */

  get totalStock(): number {

    return this.medicines.reduce(
      (total, medicine) =>
        total + medicine.quantity,
      0
    );
  }

  /* =========================================================
     LOW STOCK
     ========================================================= */

  get lowStockCount(): number {

    return this.medicines.filter(
      medicine =>
        medicine.status === 'Low Stock'
    ).length;
  }

  /* =========================================================
     OUT OF STOCK
     ========================================================= */

  get outOfStockCount(): number {

    return this.medicines.filter(
      medicine =>
        medicine.status === 'Out of Stock'
    ).length;
  }

  /* =========================================================
     FORMAT CURRENCY
     ========================================================= */

  formatCurrency(value: number): string {

    return new Intl.NumberFormat(
      'en-TZ',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }
    ).format(value);
  }
}