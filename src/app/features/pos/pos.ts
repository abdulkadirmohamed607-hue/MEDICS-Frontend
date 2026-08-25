import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface Medicine {
  id: number;
  name: string;
  code: string;
  category: string;
  price: number;
  stock: number;
  expiryDate: string;
}

interface CartItem {
  medicine: Medicine;
  quantity: number;
}

@Component({
  selector: 'app-point-of-sales',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './pos.html',
  styleUrl: './pos.css'
})
export class PointOfSales {

  /* =====================================================
     SEARCH & FILTERS
     ===================================================== */

  searchTerm = signal('');
  selectedCategory = signal('all');

  customerName = signal('');

  paymentMethod = signal('Cash');

  amountPaid = signal(0);

  discount = signal(0);


  /* =====================================================
     SAMPLE MEDICINES
     ===================================================== */

  medicines = signal<Medicine[]>([

    {
      id: 1,
      name: 'Paracetamol 500mg',
      code: 'PCM-500',
      category: 'Analgesics',
      price: 500,
      stock: 150,
      expiryDate: '2027-05-20'
    },

    {
      id: 2,
      name: 'Amoxicillin 500mg',
      code: 'AMX-500',
      category: 'Antibiotics',
      price: 1200,
      stock: 80,
      expiryDate: '2027-02-15'
    },

    {
      id: 3,
      name: 'Ibuprofen 400mg',
      code: 'IBU-400',
      category: 'Analgesics',
      price: 800,
      stock: 95,
      expiryDate: '2027-08-10'
    },

    {
      id: 4,
      name: 'Cetirizine 10mg',
      code: 'CTZ-010',
      category: 'Antihistamines',
      price: 700,
      stock: 60,
      expiryDate: '2027-11-30'
    },

    {
      id: 5,
      name: 'Omeprazole 20mg',
      code: 'OMP-020',
      category: 'Gastrointestinal',
      price: 1000,
      stock: 45,
      expiryDate: '2027-04-12'
    },

    {
      id: 6,
      name: 'Metformin 500mg',
      code: 'MET-500',
      category: 'Diabetes',
      price: 900,
      stock: 70,
      expiryDate: '2028-01-25'
    },

    {
      id: 7,
      name: 'Azithromycin 500mg',
      code: 'AZI-500',
      category: 'Antibiotics',
      price: 1800,
      stock: 35,
      expiryDate: '2027-09-18'
    },

    {
      id: 8,
      name: 'ORS Sachet',
      code: 'ORS-001',
      category: 'Other',
      price: 500,
      stock: 200,
      expiryDate: '2028-03-10'
    }

  ]);


  /* =====================================================
     CART
     ===================================================== */

  cart = signal<CartItem[]>([]);


  /* =====================================================
     CATEGORIES
     ===================================================== */

  categories = computed(() => {

    const values = this.medicines()
      .map(medicine => medicine.category);

    return [...new Set(values)];

  });


  /* =====================================================
     FILTERED MEDICINES
     ===================================================== */

  filteredMedicines = computed(() => {

    const search = this.searchTerm()
      .trim()
      .toLowerCase();

    const category = this.selectedCategory();

    return this.medicines().filter(medicine => {

      const matchesSearch =
        medicine.name.toLowerCase().includes(search) ||
        medicine.code.toLowerCase().includes(search);

      const matchesCategory =
        category === 'all' ||
        medicine.category === category;

      return matchesSearch && matchesCategory;

    });

  });


  /* =====================================================
     SUBTOTAL
     ===================================================== */

  subtotal = computed(() => {

    return this.cart().reduce(
      (total, item) =>
        total + (item.medicine.price * item.quantity),
      0
    );

  });


  /* =====================================================
     DISCOUNT AMOUNT
     ===================================================== */

  discountAmount = computed(() => {

    const value = Number(this.discount());

    if (value < 0) {
      return 0;
    }

    if (value > this.subtotal()) {
      return this.subtotal();
    }

    return value;

  });


  /* =====================================================
     GRAND TOTAL
     ===================================================== */

  grandTotal = computed(() => {

    return Math.max(
      0,
      this.subtotal() - this.discountAmount()
    );

  });


  /* =====================================================
     TOTAL ITEMS
     ===================================================== */

  totalItems = computed(() => {

    return this.cart().reduce(
      (total, item) =>
        total + item.quantity,
      0
    );

  });


  /* =====================================================
     CHANGE
     ===================================================== */

  changeAmount = computed(() => {

    const paid = Number(this.amountPaid());

    return Math.max(
      0,
      paid - this.grandTotal()
    );

  });


  /* =====================================================
     REMAINING PAYMENT
     ===================================================== */

  remainingAmount = computed(() => {

    const paid = Number(this.amountPaid());

    return Math.max(
      0,
      this.grandTotal() - paid
    );

  });


  /* =====================================================
     ADD TO CART
     ===================================================== */

  addToCart(medicine: Medicine): void {

    if (medicine.stock <= 0) {

      alert('This medicine is out of stock.');

      return;
    }

    const existing = this.cart().find(
      item =>
        item.medicine.id === medicine.id
    );

    if (existing) {

      if (existing.quantity >= medicine.stock) {

        alert(
          `Only ${medicine.stock} units of ${medicine.name} are available.`
        );

        return;
      }

      this.cart.update(items =>
        items.map(item =>
          item.medicine.id === medicine.id
            ? {
                ...item,
                quantity: item.quantity + 1
              }
            : item
        )
      );

      return;
    }

    this.cart.update(items => [

      ...items,

      {
        medicine,
        quantity: 1
      }

    ]);

  }


  /* =====================================================
     INCREASE QUANTITY
     ===================================================== */

  increaseQuantity(item: CartItem): void {

    if (item.quantity >= item.medicine.stock) {

      alert(
        `Only ${item.medicine.stock} units are available.`
      );

      return;
    }

    this.cart.update(items =>
      items.map(cartItem =>
        cartItem.medicine.id === item.medicine.id
          ? {
              ...cartItem,
              quantity: cartItem.quantity + 1
            }
          : cartItem
      )
    );

  }


  /* =====================================================
     DECREASE QUANTITY
     ===================================================== */

  decreaseQuantity(item: CartItem): void {

    if (item.quantity <= 1) {

      this.removeFromCart(item);

      return;
    }

    this.cart.update(items =>
      items.map(cartItem =>
        cartItem.medicine.id === item.medicine.id
          ? {
              ...cartItem,
              quantity: cartItem.quantity - 1
            }
          : cartItem
      )
    );

  }


  /* =====================================================
     REMOVE FROM CART
     ===================================================== */

  removeFromCart(item: CartItem): void {

    this.cart.update(items =>
      items.filter(
        cartItem =>
          cartItem.medicine.id !== item.medicine.id
      )
    );

  }


  /* =====================================================
     CLEAR CART
     ===================================================== */

  clearCart(): void {

    if (this.cart().length === 0) {
      return;
    }

    const confirmed = confirm(
      'Are you sure you want to clear the cart?'
    );

    if (!confirmed) {
      return;
    }

    this.cart.set([]);

    this.amountPaid.set(0);

    this.discount.set(0);

  }


  /* =====================================================
     COMPLETE SALE
     ===================================================== */

  completeSale(): void {

    if (this.cart().length === 0) {

      alert(
        'Please add at least one medicine to the cart.'
      );

      return;
    }

    const paid = Number(this.amountPaid());

    if (paid < this.grandTotal()) {

      alert(
        `Insufficient payment. Remaining amount: ${this.formatCurrency(
          this.remainingAmount()
        )}`
      );

      return;
    }

    const saleNumber =
      'SAL-' + new Date().getTime();

    alert(
      `Sale completed successfully!\n\n` +
      `Sale No: ${saleNumber}\n` +
      `Customer: ${this.customerName() || 'Walk-in Customer'}\n` +
      `Total: ${this.formatCurrency(this.grandTotal())}\n` +
      `Paid: ${this.formatCurrency(paid)}\n` +
      `Change: ${this.formatCurrency(this.changeAmount())}`
    );

    this.cart.set([]);

    this.customerName.set('');

    this.amountPaid.set(0);

    this.discount.set(0);

  }


  /* =====================================================
     QUICK PAYMENT
     ===================================================== */

  setPaymentAmount(amount: number): void {

    this.amountPaid.set(amount);

  }


  /* =====================================================
     EXACT PAYMENT
     ===================================================== */

  payExact(): void {

    this.amountPaid.set(
      this.grandTotal()
    );

  }


  /* =====================================================
     VIEW MEDICINE
     ===================================================== */

  viewMedicine(medicine: Medicine): void {

    alert(
      `Medicine Details\n\n` +
      `Name: ${medicine.name}\n` +
      `Code: ${medicine.code}\n` +
      `Category: ${medicine.category}\n` +
      `Price: ${this.formatCurrency(medicine.price)}\n` +
      `Stock: ${medicine.stock}\n` +
      `Expiry: ${medicine.expiryDate}`
    );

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
    ).format(value) + ' TZS';

  }


  /* =====================================================
     CART ITEM TOTAL
     ===================================================== */

  getCartItemTotal(item: CartItem): number {

    return item.medicine.price * item.quantity;

  }

}