import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { QuoteService } from '../../../core/services/quote.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let quoteService: jasmine.SpyObj<QuoteService>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    notifications = jasmine.createSpyObj('NotificationService', [
      'success',
      'error',
    ]);
    quoteService = jasmine.createSpyObj('QuoteService', [
      'getQuotes',
      'getKpis',
    ]);
    quoteService.getKpis.and.returnValue(
      of({ pending: 1, calculated: 0, approved: 0 }),
    );
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: NotificationService, useValue: notifications },
        provideRouter([]),
        { provide: QuoteService, useValue: quoteService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
  });

  it('should list the quotes', () => {
    quoteService.getQuotes.and.returnValue(
      of({
        content: [
          {
            id: 1,
            customerName: 'Transporte BR',
            customerCnpj: '11.111.111/0001-11',
            status: 'PENDING',
            totalPremium: null,
          },
        ],
        totalElements: 1,
      } as any),
    );

    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('.quote-name a');
    expect(link.textContent).toContain('Transporte BR');
    expect(link.getAttribute('href')).toBe('/quotes/edit/1');
  });

  it('should show when the quotes cannot be loaded', () => {
    spyOn(console, 'error');
    quoteService.getQuotes.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    expect(notifications.error).toHaveBeenCalledOnceWith(
      'Não foi possível carregar as cotações.',
    );
    expect(fixture.componentInstance.isLoading).toBeFalse();
  });

  it('should tell an empty search from an account without quotes', () => {
    quoteService.getQuotes.and.returnValue(
      of({ content: [], totalElements: 0 } as any),
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Você ainda não tem cotações.',
    );

    fixture.componentInstance.filterForm.patchValue({ term: 'zzz' });
    fixture.componentInstance.loadQuotes();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Nenhuma cotação encontrada com esses filtros.',
    );
  });

  it('should show the pagination in Portuguese', () => {
    quoteService.getQuotes.and.returnValue(
      of({ content: [], totalElements: 25 } as any),
    );

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.querySelector('mat-paginator').textContent;
    expect(text).toContain('Itens por página:');
    expect(text).toContain('1 – 10 de 25');
  });

  it('should filter by status as soon as the tab is chosen', () => {
    quoteService.getQuotes.and.returnValue(
      of({ content: [], totalElements: 0 } as any),
    );
    fixture.detectChanges();
    const tabs = fixture.nativeElement.querySelectorAll('.tab');
    expect(tabs[0].textContent).toContain('1');
    quoteService.getQuotes.calls.reset();

    tabs[1].click();
    fixture.detectChanges();

    expect(quoteService.getQuotes).toHaveBeenCalledOnceWith(0, 10, {
      term: '',
      status: 'PENDING',
    });
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
    expect(tabs[0].getAttribute('aria-pressed')).toBe('false');
  });
});
