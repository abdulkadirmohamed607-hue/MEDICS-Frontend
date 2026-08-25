import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

type StockStatus =
  | 'Not Counted'
  | 'Matched'
  | 'Shortage'
  | 'Overage'
  | 'Adjusted';

interface StockItem {
  id: number;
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
  selector: 'app-stock-taking',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './stock-taking.html',
  styleUrl: './stock-taking.css'
})
export class StockTaking {

  /* =====================================================
     SEARCH & FILTER
     ===================================================== */

  searchTerm = '';

  selectedCategory = 'All';

  selectedStatus = 'All';


  /* =====================================================
     STOCK DATA
     ===================================================== */

  stockItems: StockItem[] = [

    {
      id: 1,
      code: 'PCM-500',
      name: 'Paracetamol 500mg',
      category: 'Analgesics',
      unit: 'Tablets',
      systemStock: 250,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 2,
      code: 'AMX-500',
      name: 'Amoxicillin 500mg',
      category: 'Antibiotics',
      unit: 'Capsules',
      systemStock: 180,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 3,
      code: 'IBU-400',
      name: 'Ibuprofen 400mg',
      category: 'Analgesics',
      unit: 'Tablets',
      systemStock: 120,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 4,
      code: 'CET-10',
      name: 'Cetirizine 10mg',
      category: 'Antihistamines',
      unit: 'Tablets',
      systemStock: 95,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 5,
      code: 'ORS-001',
      name: 'ORS Sachets',
      category: 'Rehydration',
      unit: 'Sachets',
      systemStock: 300,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 6,
      code: 'MET-500',
      name: 'Metformin 500mg',
      category: 'Antidiabetics',
      unit: 'Tablets',
      systemStock: 150,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 7,
      code: 'AZI-500',
      name: 'Azithromycin 500mg',
      category: 'Antibiotics',
      unit: 'Tablets',
      systemStock: 80,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    },

    {
      id: 8,
      code: 'DIC-50',
      name: 'Diclofenac 50mg',
      category: 'Analgesics',
      unit: 'Tablets',
      systemStock: 110,
      physicalStock: null,
      variance: 0,
      status: 'Not Counted',
      lastCounted: 'Not counted'
    }

  ];


  /* =====================================================
     CATEGORIES
     ===================================================== */

  get categories(): string[] {

    return [
      ...new Set(
        this.stockItems.map(
          item => item.category
        )
      )
    ];

  }


  /* =====================================================
     FILTERED ITEMS
     ===================================================== */

  get filteredStockItems(): StockItem[] {

    const search =
      this.searchTerm
        .trim()
        .toLowerCase();

    return this.stockItems.filter(item => {

      const matchesSearch =
        !search ||
        item.name
          .toLowerCase()
          .includes(search) ||

        item.code
          .toLowerCase()
          .includes(search) ||

        item.category
          .toLowerCase()
          .includes(search);

      const matchesCategory =
        this.selectedCategory === 'All' ||
        item.category === this.selectedCategory;

      const matchesStatus =
        this.selectedStatus === 'All' ||
        item.status === this.selectedStatus;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus
      );

    });

  }


  /* =====================================================
     SUMMARY
     ===================================================== */

  get totalItems(): number {

    return this.stockItems.length;

  }


  get countedItems(): number {

    return this.stockItems.filter(
      item =>
        item.physicalStock !== null
    ).length;

  }


  get matchedItems(): number {

    return this.stockItems.filter(
      item =>
        item.status === 'Matched'
    ).length;

  }


  get varianceItems(): number {

    return this.stockItems.filter(
      item =>
        item.status === 'Shortage' ||
        item.status === 'Overage'
    ).length;

  }


  /* =====================================================
     ITEMS READY FOR ADJUSTMENT
     ===================================================== */

  get adjustableItems(): number {

    return this.stockItems.filter(
      item =>
        item.physicalStock !== null &&
        item.status !== 'Adjusted'
    ).length;

  }


  /* =====================================================
     UPDATE PHYSICAL STOCK
     ===================================================== */

  updatePhysicalStock(
    item: StockItem,
    value: number | string | null
  ): void {

    if (
      value === null ||
      value === '' ||
      value === undefined
    ) {

      item.physicalStock = null;

      item.variance = 0;

      item.status = 'Not Counted';

      return;

    }

    const quantity = Number(value);

    if (
      Number.isNaN(quantity) ||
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


  /* =====================================================
     CALCULATE VARIANCE
     ===================================================== */

  calculateVariance(
    item: StockItem
  ): void {

    if (item.physicalStock === null) {

      item.variance = 0;

      item.status = 'Not Counted';

      return;

    }

    item.variance =
      item.physicalStock -
      item.systemStock;


    if (item.variance === 0) {

      item.status = 'Matched';

    }

    else if (item.variance < 0) {

      item.status = 'Shortage';

    }

    else {

      item.status = 'Overage';

    }

  }


  /* =====================================================
     SAVE STOCK TAKING
     ===================================================== */

  saveStockTaking(): void {

    const counted =
      this.stockItems.filter(
        item =>
          item.physicalStock !== null
      );

    if (counted.length === 0) {

      alert(
        'Please enter physical stock for at least one medicine.'
      );

      return;

    }

    const today =
      this.getToday();

    counted.forEach(item => {

      item.lastCounted = today;

    });

    alert(
      `Stock taking saved successfully.\n\n${counted.length} medicine(s) counted.`
    );

  }


  /* =====================================================
     APPLY STOCK ADJUSTMENT
     ===================================================== */

  applyStockAdjustment(): void {

    const itemsToAdjust =
      this.stockItems.filter(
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


    const hasVariance =
      itemsToAdjust.some(
        item =>
          item.variance !== 0
      );


    let message =
      `You are about to adjust ${itemsToAdjust.length} medicine(s).`;


    if (hasVariance) {

      message +=
        '\n\nThis will update System Stock to the Physical Stock count.';

    }


    message +=
      '\n\nDo you want to continue?';


    const confirmed =
      confirm(message);


    if (!confirmed) {

      return;

    }


    const today =
      this.getToday();


    itemsToAdjust.forEach(item => {

      if (
        item.physicalStock !== null
      ) {

        /*
         * ACTUAL STOCK ADJUSTMENT
         *
         * System Stock becomes
         * Physical Stock.
         */

        item.systemStock =
          item.physicalStock;


        item.variance = 0;

        item.status = 'Adjusted';

        item.lastCounted = today;

      }

    });


    alert(
      `Stock adjustment completed successfully.\n\n${itemsToAdjust.length} medicine(s) adjusted.`
    );

  }


  /* =====================================================
     ADJUST SINGLE ITEM
     ===================================================== */

  adjustSingleItem(
    item: StockItem
  ): void {

    if (
      item.physicalStock === null
    ) {

      alert(
        'Please enter physical stock before adjustment.'
      );

      return;

    }


    const confirmed =
      confirm(
        `Adjust stock for ${item.name}?\n\n` +
        `System Stock: ${this.formatNumber(item.systemStock)}\n` +
        `Physical Stock: ${this.formatNumber(item.physicalStock)}\n\n` +
        `The system stock will be changed to ${this.formatNumber(item.physicalStock)}.`
      );


    if (!confirmed) {

      return;

    }


    item.systemStock =
      item.physicalStock;

    item.variance = 0;

    item.status = 'Adjusted';

    item.lastCounted =
      this.getToday();


    alert(
      `${item.name} stock adjusted successfully.`
    );

  }


  /* =====================================================
     RESET COUNT
     ===================================================== */

  resetCount(): void {

    const confirmed =
      confirm(
        'Are you sure you want to reset all physical counts?'
      );

    if (!confirmed) {

      return;

    }


    this.stockItems.forEach(
      item => {

        item.physicalStock = null;

        item.variance = 0;

        item.status = 'Not Counted';

      }
    );

  }


  /* =====================================================
     CLEAR FILTERS
     ===================================================== */

  clearFilters(): void {

    this.searchTerm = '';

    this.selectedCategory = 'All';

    this.selectedStatus = 'All';

  }


  /* =====================================================
     STATUS CLASS
     ===================================================== */

  getStatusClass(
    status: StockStatus
  ): string {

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


  /* =====================================================
     VARIANCE CLASS
     ===================================================== */

  getVarianceClass(
    variance: number
  ): string {

    if (variance === 0) {

      return 'variance-zero';

    }

    if (variance < 0) {

      return 'variance-negative';

    }

    return 'variance-positive';

  }


  /* =====================================================
     FORMAT NUMBER
     ===================================================== */

  formatNumber(
    value: number
  ): string {

    return new Intl.NumberFormat(
      'en-US'
    ).format(value);

  }


  /* =====================================================
     TODAY
     ===================================================== */

  private getToday(): string {

    const date =
      new Date();

    const year =
      date.getFullYear();

    const month =
      String(
        date.getMonth() + 1
      ).padStart(2, '0');

    const day =
      String(
        date.getDate()
      ).padStart(2, '0');

    return `${year}-${month}-${day}`;

  }

}