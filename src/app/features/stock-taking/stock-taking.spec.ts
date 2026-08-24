import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StockTaking } from './stock-taking';

describe('StockTaking', () => {
  let component: StockTaking;
  let fixture: ComponentFixture<StockTaking>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StockTaking],
    }).compileComponents();

    fixture = TestBed.createComponent(StockTaking);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
