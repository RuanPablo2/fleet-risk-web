import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { QuoteService } from '../../../core/services/quote.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { QuoteEditComponent } from './quote-edit.component';

describe('QuoteEditComponent', () => {
  let component: QuoteEditComponent;
  let fixture: ComponentFixture<QuoteEditComponent>;
  let quoteStatus: Subject<string>;
  let quoteService: jasmine.SpyObj<QuoteService>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    notifications = jasmine.createSpyObj('NotificationService', [
      'success',
      'error',
    ]);
    quoteService = jasmine.createSpyObj('QuoteService', [
      'getQuoteById',
      'calculateQuote',
      'approveQuote',
      'generateBrokerMessage',
    ]);
    quoteStatus = new Subject();
    quoteService.getQuoteById.and.returnValue(
      of({
        id: 1,
        customerName: 'Transporte BR',
        customerCnpj: '11.111.111/0001-91',
        status: 'PENDING',
        totalPremium: null,
        vehicles: [{ licensePlate: 'ABC-1234', coverages: [] }],
      } as any),
    );
    await TestBed.configureTestingModule({
      imports: [QuoteEditComponent],
      providers: [
        { provide: NotificationService, useValue: notifications },
        provideRouter([]),
        { provide: QuoteService, useValue: quoteService },
        {
          provide: WebsocketService,
          useValue: { watchQuoteStatus: () => quoteStatus },
        },
      ],
    }).compileComponents();

    jasmine.clock().install();
    spyOn(console, 'error');
    fixture = TestBed.createComponent(QuoteEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => jasmine.clock().uninstall());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show why the calculation was refused', () => {
    quoteService.calculateQuote.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 502, error: { code: 'FIPE_502' } }),
      ),
    );

    component.onSubmit(true);

    expect(notifications.error).toHaveBeenCalledOnceWith(
      jasmine.stringContaining('Tabela FIPE'),
    );
    expect(component.isCalculating).toBeFalse();
  });

  it('should stop waiting when the calculation never finishes', () => {
    quoteService.calculateQuote.and.returnValue(of({}));

    component.onSubmit(true);
    jasmine.clock().tick(60000);
    expect(component.isCalculating).toBeTrue();
    jasmine.clock().tick(3000);

    expect(component.isCalculating).toBeFalse();
    expect(component.isSubmitting).toBeFalse();
    expect(notifications.error).toHaveBeenCalledTimes(1);
  });

  it('should not alert after leaving the screen', () => {
    quoteService.calculateQuote.and.returnValue(of({}));

    component.onSubmit(true);
    fixture.destroy();
    jasmine.clock().tick(120000);

    expect(notifications.error).not.toHaveBeenCalled();
  });

  function loadQuote(status: string, totalPremium: number | null) {
    quoteService.getQuoteById.and.returnValue(
      of({
        id: 1,
        customerName: 'Transporte BR',
        customerCnpj: '11.111.111/0001-91',
        status,
        totalPremium,
        vehicles: [
          {
            licensePlate: 'ABC-1234',
            coverages: [],
            calculatedPremium: totalPremium,
          },
        ],
      } as any),
    );
  }

  it('should keep an approved quote editable and explain the rule', () => {
    loadQuote('APPROVED', 100);
    component.loadQuoteData();
    fixture.detectChanges();
    expect(component.status.label).toBe('Aprovado');
    expect(fixture.nativeElement.textContent).toContain(
      'Você pode reaproveitar esta cotação.',
    );

    component.customerForm.patchValue({ customerName: 'Outro nome' });
    fixture.detectChanges();
    expect(component.customerForm.enabled).toBeTrue();
    expect(component.status.label).toBe('Precisa recalcular');
    expect(component.vehicles[0].calculatedPremium).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'A cotação mudou e o prêmio foi apagado.',
    );
  });

  it('should follow the calculation until the premium is saved', () => {
    quoteService.calculateQuote.and.returnValue(of({}));
    component.onSubmit(true);
    expect(component.calculationStep).toBe('calculating');

    quoteStatus.next('CALCULATED');
    expect(component.calculationStep).toBe('calculating');

    loadQuote('CALCULATED', 100);
    quoteStatus.next('CALCULATED');
    expect(component.calculationStep).toBe('done');
    expect(component.isCalculating).toBeFalse();
    expect(component.status.label).toBe('Calculado');
  });

  it('should discard the sales message when the quote changes', () => {
    loadQuote('CALCULATED', 100);
    component.loadQuoteData();
    quoteService.generateBrokerMessage.and.returnValue(
      of({ message: 'Total & prazo' }),
    );
    component.generateAIPitch();
    expect(component.whatsappUrl).toBe(
      'https://wa.me/?text=Total%20%26%20prazo',
    );

    component.removeVehicle(0);

    expect(component.salesPitch).toBe('');
  });

  it('should only approve after the confirmation', () => {
    component.quoteId = 1;
    quoteService.approveQuote.and.returnValue(of({} as any));
    const open = spyOn(
      fixture.debugElement.injector.get(MatDialog),
      'open',
    ).and.returnValue({ afterClosed: () => of(undefined) } as any);

    component.onApproveQuote();
    expect(quoteService.approveQuote).not.toHaveBeenCalled();

    open.and.returnValue({ afterClosed: () => of(true) } as any);
    component.onApproveQuote();
    expect(quoteService.approveQuote).toHaveBeenCalledOnceWith(1);
  });
});
