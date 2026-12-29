import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import {
  MatPaginatorIntl,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CurrencyPipe, NgClass } from '@angular/common';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  QuoteService,
  QuoteResponse,
  QuoteKpiResponse,
} from '../../../core/services/quote.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { createPaginatorIntl } from '../../../core/utils/paginator-intl';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatTooltipModule,
    MatIconModule,
    MatCardModule,
    ReactiveFormsModule,
    CurrencyPipe,
    NgClass,
  ],
  providers: [{ provide: MatPaginatorIntl, useFactory: createPaginatorIntl }],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private quoteService = inject(QuoteService);
  private notifications = inject(NotificationService);
  private fb = inject(FormBuilder);

  quotes: QuoteResponse[] = [];
  kpis: QuoteKpiResponse = { pending: 0, calculated: 0, approved: 0 };

  displayedColumns: string[] = [
    'id',
    'customerName',
    'customerCnpj',
    'totalPremium',
    'status',
    'actions',
  ];

  totalElements = 0;
  pageSize = 10;
  currentPage = 0;
  isLoading = false;
  emptyReason: 'filters' | 'no-quotes' | null = null;

  filterForm: FormGroup = this.fb.group({
    term: [''],
    status: [''],
  });

  ngOnInit() {
    this.loadQuotes();
    this.loadKpis();

    this.filterForm.valueChanges
      .pipe(debounceTime(500), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage = 0;
        this.loadQuotes();
      });
  }

  loadKpis() {
    this.quoteService.getKpis().subscribe({
      next: (data) => (this.kpis = data),
      error: (err) => console.error('Erro ao carregar KPIs', err),
    });
  }

  loadQuotes() {
    this.isLoading = true;
    const filters = this.filterForm.value;

    this.quoteService
      .getQuotes(this.currentPage, this.pageSize, filters)
      .subscribe({
        next: (page) => {
          this.quotes = page.content;
          this.totalElements = page.totalElements;
          this.emptyReason = this.getEmptyReason(page.content.length, filters);
          this.isLoading = false;
        },
        error: (err) => {
          console.error('Erro ao carregar cotações:', err);
          this.notifications.error(
            getApiErrorMessage(err, 'Não foi possível carregar as cotações.'),
          );
          this.isLoading = false;
        },
      });
  }

  private getEmptyReason(
    count: number,
    filters: { term: string; status: string },
  ) {
    if (count > 0) return null;
    return filters.term || filters.status ? 'filters' : 'no-quotes';
  }

  onPageChange(event: PageEvent) {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadQuotes();
  }

  clearFilters() {
    this.filterForm.reset({ term: '', status: '' });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PENDING':
        return 'status-pending';
      case 'CALCULATED':
        return 'status-calculated';
      case 'APPROVED':
        return 'status-approved';
      default:
        return 'status-default';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'PENDING':
        return 'Pendente';
      case 'CALCULATED':
        return 'Calculado';
      case 'APPROVED':
        return 'Aprovado';
      default:
        return status;
    }
  }
}
