import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StockTaking } from './stock-taking';

describe('StockTaking', () => {

  let component: StockTaking;
  let fixture: ComponentFixture<StockTaking>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({

      imports: [
        StockTaking
      ]

    }).compileComponents();


    fixture =
      TestBed.createComponent(
        StockTaking
      );

    component =
      fixture.componentInstance;

    fixture.detectChanges();

  });


  it('should create', () => {

    expect(component)
      .toBeTruthy();

  });


  it('should calculate matched stock', () => {

    const item =
      component.stockItems[0];

    component.updatePhysicalStock(
      item,
      item.systemStock
    );

    expect(item.variance)
      .toBe(0);

    expect(item.status)
      .toBe('Matched');

  });


  it('should calculate shortage', () => {

    const item =
      component.stockItems[0];

    component.updatePhysicalStock(
      item,
      item.systemStock - 10
    );

    expect(item.variance)
      .toBe(-10);

    expect(item.status)
      .toBe('Shortage');

  });


  it('should calculate overage', () => {

    const item =
      component.stockItems[0];

    component.updatePhysicalStock(
      item,
      item.systemStock + 10
    );

    expect(item.variance)
      .toBe(10);

    expect(item.status)
      .toBe('Overage');

  });

});