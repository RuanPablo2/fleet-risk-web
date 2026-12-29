import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { QuoteService } from '../../../core/services/quote.service';
import { QuoteCreateComponent } from './quote-create.component';

describe('QuoteCreateComponent', () => {
  let component: QuoteCreateComponent;
  let fixture: ComponentFixture<QuoteCreateComponent>;
  let quoteService: jasmine.SpyObj<QuoteService>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    notifications = jasmine.createSpyObj('NotificationService', [
      'success',
      'error',
    ]);
    quoteService = jasmine.createSpyObj('QuoteService', [
      'createQuote',
      'calculateQuote',
    ]);
    await TestBed.configureTestingModule({
      imports: [QuoteCreateComponent],
      providers: [
        { provide: NotificationService, useValue: notifications },
        provideRouter([]),
        { provide: QuoteService, useValue: quoteService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QuoteCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open the saved draft when the calculation is refused', () => {
    spyOn(console, 'error');
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    quoteService.createQuote.and.returnValue(of({ id: 7 }));
    quoteService.calculateQuote.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 502, error: { code: 'FIPE_502' } }),
      ),
    );
    component.customerForm.setValue({
      customerName: 'Transporte BR',
      customerCnpj: '11.111.111/0001-91',
    });
    component.vehicles = [{ licensePlate: 'ABC-1234', coverages: [] } as any];

    component.onSubmit(true);

    expect(notifications.error).toHaveBeenCalledOnceWith(
      jasmine.stringMatching(/Rascunho salvo.*Tabela FIPE/),
    );
    expect(navigate).toHaveBeenCalledOnceWith(['/quotes/edit', 7]);
  });

  it('should ask for a valid CNPJ and at least one vehicle', () => {
    component.customerForm.setValue({
      customerName: 'Transporte BR',
      customerCnpj: '11.111.111/0001-11',
    });

    component.onSubmit(false);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('CNPJ inválido. Confira os números.');
    expect(text).toContain('Adicione pelo menos um veículo');
    expect(quoteService.createQuote).not.toHaveBeenCalled();
  });
});
