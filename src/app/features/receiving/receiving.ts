
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface ReceivingItem {
  id: number;
  medicineCode: string;
  medicineName: string;
  category: string;
  supplier: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  status: 'Pending' | 'Received' | 'Rejected';
}

@Component({
  selector: 'app-receiving',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './receiving.html',
  styleUrl: './receiving.css'
})
export class Receiving {

  searchTerm = '';
  selectedStatus = 'All';

  showForm = false;
  editingId: number | null = null;

  receivingForm = {
    medicineCode: '',
    medicineName: '',
    category: '',
    supplier: '',
    batchNumber: '',
    expiryDate: '',
    quantity: 0,
    unitCost: 0
  };

  receivingItems: ReceivingItem[] = [
    {
      id: 1,
      medicineCode: 'PCM-500',
      medicineName: 'Paracetamol 500mg',
      category: 'Analgesics',
      supplier: 'MediCare Suppliers',
      batchNumber: 'PCM2026A01',
      expiryDate: '2027-08-15',
      quantity: 500,
      unitCost: 50,
      totalCost: 25000,
      status: 'Received'
    },
    {
      id: 2,
      medicineCode: 'AMX-500',
      medicineName: 'Amoxicillin 500mg',
      category: 'Antibiotics',
      supplier: 'PharmaLink Ltd',
      batchNumber: 'AMX2026B02',
      expiryDate: '2027-05-20',
      quantity: 300,
      unitCost: 120,
      totalCost: 36000,
      status: 'Received'
    },
    {
      id: 3,
      medicineCode: 'IBU-400',
      medicineName: 'Ibuprofen 400mg',
      category: 'Analgesics',
      supplier: 'MediCare Suppliers',
      batchNumber: 'IBU2026C03',
      expiryDate: '2027-11-10',
      quantity: 200,
      unitCost: 80,
      totalCost: 16000,
      status: 'Pending'
    }
  ];

  get categories(): string[] {
    return [
      ...new Set(
        this.receivingItems.map(item => item.category)
      )
    ];
  }

  get filteredItems(): ReceivingItem[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.receivingItems.filter(item => {

      const matchesSearch =
        !search ||
        item.medicineName.toLowerCase().includes(search) ||
        item.medicineCode.toLowerCase().includes(search) ||
        item.supplier.toLowerCase().includes(search) ||
        item.batchNumber.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'All' ||
        item.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get totalReceipts(): number {
    return this.receivingItems.length;
  }

  get receivedItems(): number {
    return this.receivingItems.filter(
      item => item.status === 'Received'
    ).length;
  }

  get pendingItems(): number {
    return this.receivingItems.filter(
      item => item.status === 'Pending'
    ).length;
  }

  get totalQuantity(): number {
    return this.receivingItems.reduce(
      (total, item) => total + item.quantity,
      0
    );
  }

  get totalValue(): number {
    return this.receivingItems.reduce(
      (total, item) => total + item.totalCost,
      0
    );
  }

  get formTotal(): number {
    return (
      Number(this.receivingForm.quantity || 0) *
      Number(this.receivingForm.unitCost || 0)
    );
  }

  openForm(): void {
    this.editingId = null;

    this.receivingForm = {
      medicineCode: '',
      medicineName: '',
      category: '',
      supplier: '',
      batchNumber: '',
      expiryDate: '',
      quantity: 0,
      unitCost: 0
    };

    this.showForm = true;
  }

  editItem(item: ReceivingItem): void {
    this.editingId = item.id;

    this.receivingForm = {
      medicineCode: item.medicineCode,
      medicineName: item.medicineName,
      category: item.category,
      supplier: item.supplier,
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
      quantity: item.quantity,
      unitCost: item.unitCost
    };

    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  saveReceiving(): void {

    if (
      !this.receivingForm.medicineCode.trim() ||
      !this.receivingForm.medicineName.trim() ||
      !this.receivingForm.category.trim() ||
      !this.receivingForm.supplier.trim() ||
      !this.receivingForm.batchNumber.trim() ||
      !this.receivingForm.expiryDate ||
      this.receivingForm.quantity <= 0 ||
      this.receivingForm.unitCost <= 0
    ) {
      alert('Please complete all required fields.');
      return;
    }

    const totalCost = this.formTotal;

    if (this.editingId !== null) {

      const index = this.receivingItems.findIndex(
        item => item.id === this.editingId
      );

      if (index !== -1) {
        this.receivingItems[index] = {
          ...this.receivingItems[index],
          medicineCode: this.receivingForm.medicineCode,
          medicineName: this.receivingForm.medicineName,
          category: this.receivingForm.category,
          supplier: this.receivingForm.supplier,
          batchNumber: this.receivingForm.batchNumber,
          expiryDate: this.receivingForm.expiryDate,
          quantity: Number(this.receivingForm.quantity),
          unitCost: Number(this.receivingForm.unitCost),
          totalCost,
          status: 'Pending'
        };
      }

      alert('Receiving record updated successfully.');

    } else {

      const newItem: ReceivingItem = {
        id: this.getNextId(),
        medicineCode: this.receivingForm.medicineCode,
        medicineName: this.receivingForm.medicineName,
        category: this.receivingForm.category,
        supplier: this.receivingForm.supplier,
        batchNumber: this.receivingForm.batchNumber,
        expiryDate: this.receivingForm.expiryDate,
        quantity: Number(this.receivingForm.quantity),
        unitCost: Number(this.receivingForm.unitCost),
        totalCost,
        status: 'Pending'
      };

      this.receivingItems.unshift(newItem);

      alert('Goods receiving record added successfully.');
    }

    this.closeForm();
  }

  markAsReceived(item: ReceivingItem): void {
    item.status = 'Received';

    alert(
      `${item.medicineName} has been marked as received.`
    );
  }

  rejectItem(item: ReceivingItem): void {
    const confirmed = confirm(
      `Are you sure you want to reject ${item.medicineName}?`
    );

    if (!confirmed) {
      return;
    }

    item.status = 'Rejected';
  }

  deleteItem(item: ReceivingItem): void {

    const confirmed = confirm(
      `Delete receiving record for ${item.medicineName}?`
    );

    if (!confirmed) {
      return;
    }

    this.receivingItems =
      this.receivingItems.filter(
        existing => existing.id !== item.id
      );
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = 'All';
  }

  getStatusClass(
    status: ReceivingItem['status']
  ): string {

    switch (status) {

      case 'Received':
        return 'status-received';

      case 'Pending':
        return 'status-pending';

      case 'Rejected':
        return 'status-rejected';

      default:
        return '';
    }
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('en-US').format(value);
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-TZ', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  }

  private getNextId(): number {
    if (this.receivingItems.length === 0) {
      return 1;
    }

    return Math.max(
      ...this.receivingItems.map(item => item.id)
    ) + 1;
  }
}