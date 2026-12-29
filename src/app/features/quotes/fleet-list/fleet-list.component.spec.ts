import { TestBed } from '@angular/core/testing';

import { CoverageType } from '../../../core/services/quote.service';
import { FleetListComponent } from './fleet-list.component';

describe('FleetListComponent', () => {
  it('should show each vehicle and tell which one to change', () => {
    const fixture = TestBed.createComponent(FleetListComponent);
    const vehicle = {
      fipeCode: '015156-4',
      yearId: '2019-5',
      modelName: 'HB20',
      coverages: [
        { type: CoverageType.CASCO, fipePercentage: 100, limitAmount: 0 },
      ],
    };
    fixture.componentRef.setInput('vehicles', [
      { ...vehicle, licensePlate: 'ABC-1234', calculatedPremium: 100 },
      { ...vehicle, licensePlate: 'DEF-5G67' },
    ]);
    const edited: number[] = [];
    const removed: number[] = [];
    fixture.componentInstance.edit.subscribe((index) => edited.push(index));
    fixture.componentInstance.remove.subscribe((index) => removed.push(index));
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.textContent).toContain('2019, FIPE 015156-4');
    expect(page.textContent).toContain('Casco 100% da FIPE');

    page
      .querySelector<HTMLElement>('[aria-label="Editar veículo DEF-5G67"]')!
      .click();
    page
      .querySelector<HTMLElement>('[aria-label="Remover veículo ABC-1234"]')!
      .click();
    expect(edited).toEqual([1]);
    expect(removed).toEqual([0]);
  });
});
