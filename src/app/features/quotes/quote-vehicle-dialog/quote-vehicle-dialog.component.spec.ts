import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { throwError } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { VehicleService } from '../../../core/services/vehicle.service';
import { QuoteVehicleDialogComponent } from './quote-vehicle-dialog.component';

describe('QuoteVehicleDialogComponent', () => {
  let component: QuoteVehicleDialogComponent;
  let fixture: ComponentFixture<QuoteVehicleDialogComponent>;
  let vehicleService: jasmine.SpyObj<VehicleService>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    notifications = jasmine.createSpyObj('NotificationService', [
      'success',
      'error',
    ]);
    vehicleService = jasmine.createSpyObj('VehicleService', [
      'searchModels',
      'getAvailableYears',
    ]);
    await TestBed.configureTestingModule({
      imports: [QuoteVehicleDialogComponent],
      providers: [
        { provide: NotificationService, useValue: notifications },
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
    expect(component.submitLabel).toBe('Adicionar 3 veículos');
  });

  it('should show when the years cannot be loaded', () => {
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

    expect(notifications.error).toHaveBeenCalledOnceWith(
      jasmine.stringContaining('Tabela FIPE'),
    );
    expect(component.isLoadingYears).toBeFalse();
  });

  it('should explain what is missing', () => {
    component.onSubmit();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Escolha um modelo da lista.');
    expect(text).toContain('Escolha o ano.');
    expect(text).toContain('Selecione pelo menos uma cobertura.');
    expect(text).toContain('Digite a placa.');
    expect(component.dialogRef.close).not.toHaveBeenCalled();
  });

  it('should ignore the value of a coverage that is not selected', () => {
    component.form.get('vehicleBase')?.patchValue({
      fipeCode: '001004-9',
      yearId: '2019-5',
    });
    component.platesArray.at(0).setValue('ABC-1234');
    component.form.get('coverages')?.patchValue({ casco: true, rcfDm: true });
    component.form.get('coverages.cascoPercentage')?.setValue(10);
    expect(component.form.valid).toBeFalse();

    component.form.get('coverages.casco')?.setValue(false);
    component.onSubmit();

    expect(component.dialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('should require the other liabilities with moral damages', () => {
    component.form.get('coverages')?.patchValue({ rcfDmo: true });

    expect(component.form.get('coverages')?.hasError('incompleteRcf')).toBeTrue();
  });

  it('should forget the model when its text changes', () => {
    component.form.get('vehicleBase')?.patchValue({
      fipeCode: '001004-9',
      modelName: 'Modelo',
      yearId: '2019-5',
    });

    component.modelSearchControl.setValue('Outro');

    expect(component.form.get('vehicleBase')?.value).toEqual({
      fipeCode: '',
      modelName: '',
      yearId: '',
    });
  });
});
