
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-pos-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  stats = [
    { label: 'Total Customers', value: 4, icon: '👥' },
    { label: 'Pending Billing', value: 0, icon: '📋' },
    { label: 'Items Dispensed', value: 0, icon: '💊' },
    { label: 'Today Transactions', value: 0, icon: '💳' }
  ];
}
