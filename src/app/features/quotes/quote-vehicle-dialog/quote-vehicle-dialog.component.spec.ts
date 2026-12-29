import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { throwError } from 'rxjs';

import { VehicleService } from '../../../core/services/vehicle.service';
import { QuoteVehicleDialogComponent } from './quote-vehicle-dialog.component';

describe('QuoteVehicleDialogComponent', () => {
  let component: QuoteVehicleDialogComponent;
  let fixture: ComponentFixture<QuoteVehicleDialogComponent>;
  let vehicleService: jasmine.SpyObj<VehicleService>;

  beforeEach(async () => {
    vehicleService = jasmine.createSpyObj('VehicleService', [
      'searchModels',
      'getAvailableYears',
    ]);
    await TestBed.configureTestingModule({
      imports: [QuoteVehicleDialogComponent],
      providers: [
        { provide: VehicleService, useValue: vehicleService },
        {
          provide: MatDialogRef,
          useValue: jasmine.createSpyObj('MatDialogRef', ['close']),
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QuoteVehicleDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ask for one plate per vehicle', () => {
    component.form.get('plateCount')?.setValue(3);

    expect(component.platesArray.length).toBe(3);
  });

  it('should show when the years cannot be loaded', () => {
    spyOn(window, 'alert');
    spyOn(console, 'error');
    vehicleService.getAvailableYears.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 502, error: { code: 'FIPE_502' } }),
      ),
    );

    component.onVehicleSelected({
      fipeCode: '001004-9',
      name: 'Modelo',
      yearId: '',
    });

    expect(window.alert).toHaveBeenCalledOnceWith(
      jasmine.stringContaining('Tabela FIPE'),
    );
    expect(component.isLoadingYears).toBeFalse();
  });
});
