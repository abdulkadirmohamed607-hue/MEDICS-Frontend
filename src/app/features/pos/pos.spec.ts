import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PointOfSales } from './pos';

describe('PointOfSales', () => {
  let component: PointOfSales;
  let fixture: ComponentFixture<PointOfSales>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PointOfSales],
    }).compileComponents();

    fixture = TestBed.createComponent(PointOfSales);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});