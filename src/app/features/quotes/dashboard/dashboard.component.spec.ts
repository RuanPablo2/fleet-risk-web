import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { QuoteService } from '../../../core/services/quote.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let quoteService: jasmine.SpyObj<QuoteService>;

  beforeEach(async () => {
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

    expect(fixture.nativeElement.textContent).toContain('Transporte BR');
  });

  it('should show when the quotes cannot be loaded', () => {
    spyOn(window, 'alert');
    spyOn(console, 'error');
    quoteService.getQuotes.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    expect(window.alert).toHaveBeenCalledOnceWith(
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
});
