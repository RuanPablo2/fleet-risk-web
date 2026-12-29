import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';

import { QuoteService } from '../../../core/services/quote.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { QuoteEditComponent } from './quote-edit.component';

describe('QuoteEditComponent', () => {
  let component: QuoteEditComponent;
  let fixture: ComponentFixture<QuoteEditComponent>;
  let quoteService: jasmine.SpyObj<QuoteService>;

  beforeEach(async () => {
    quoteService = jasmine.createSpyObj('QuoteService', [
      'getQuoteById',
      'calculateQuote',
    ]);
    quoteService.getQuoteById.and.returnValue(
      of({
        id: 1,
        customerName: 'Transporte BR',
        customerCnpj: '11.111.111/0001-11',
        status: 'PENDING',
        totalPremium: null,
        vehicles: [{ licensePlate: 'ABC-1234', coverages: [] }],
      } as any),
    );
    await TestBed.configureTestingModule({
      imports: [QuoteEditComponent],
      providers: [
        provideRouter([]),
        { provide: QuoteService, useValue: quoteService },
        {
          provide: WebsocketService,
          useValue: { watchQuoteStatus: () => NEVER },
        },
      ],
    }).compileComponents();

    jasmine.clock().install();
    spyOn(window, 'alert');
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

    expect(window.alert).toHaveBeenCalledOnceWith(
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
    expect(window.alert).toHaveBeenCalledTimes(1);
  });

  it('should not alert after leaving the screen', () => {
    quoteService.calculateQuote.and.returnValue(of({}));

    component.onSubmit(true);
    fixture.destroy();
    jasmine.clock().tick(120000);

    expect(window.alert).not.toHaveBeenCalled();
  });
});
