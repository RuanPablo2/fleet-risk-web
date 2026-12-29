import { Component, ElementRef, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CurrencyPipe } from '@angular/common';

import {
  QuoteService,
  CreateQuoteRequest,
  QuoteDetails,
} from '../../../core/services/quote.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { FieldErrorComponent } from '../../../shared/field-error/field-error.component';
import { showFormErrors } from '../../../core/utils/form-errors';
import { cnpjValidator } from '../../../core/utils/cnpj.validator';

import { QuoteVehicleDialogComponent } from '../quote-vehicle-dialog/quote-vehicle-dialog.component';

const POLLING_INTERVAL_MS = 3000;
const MAX_POLLING_ATTEMPTS = 20;

@Component({
  selector: 'app-quote-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FieldErrorComponent,
    RouterLink,
    MatStepperModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    CurrencyPipe,
  ],
  templateUrl: './quote-edit.component.html',
  styleUrl: './quote-edit.component.scss',
})
export class QuoteEditComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private quoteService = inject(QuoteService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private websocketService = inject(WebsocketService);
  private dialog = inject(MatDialog);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  salesPitch: string = '';
  isGeneratingPitch = false;

  quoteId!: number;
  isLoadingData = true;
  isSubmitting = false;
  submitted = false;
  isCalculating = false;
  isActionProcessing = false;
  isApproved = false;
  quoteDetails?: QuoteDetails;
  private pollInterval?: ReturnType<typeof setInterval>;

  customerForm: FormGroup = this.fb.group({
    customerName: ['', [Validators.required, Validators.minLength(3)]],
    customerCnpj: [
      '',
      [Validators.required, cnpjValidator],
    ],
  });

  vehicles: any[] = [];

  displayedColumns: string[] = [
    'licensePlate',
    'modelName',
    'fipeCode',
    'yearId',
    'coverages',
    'calculatedPremium',
    'actions',
  ];

  ngOnInit() {
    this.quoteId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadQuoteData();

    if (history.state && history.state.isCalculating) {
      this.isCalculating = true;
      this.isSubmitting = true;
      this.startPollingFallback();
    }

    this.customerForm.valueChanges.subscribe(() => {
      this.resetCalculationState();
    });

    this.websocketService.watchQuoteStatus(this.quoteId).subscribe((status) => {
      if (status === 'CALCULATED') {
        console.log('Recarregando a tela...');
        this.isSubmitting = false;
        this.isCalculating = false;
        this.loadQuoteData();
      }
    });
  }

  ngOnDestroy() {
    clearInterval(this.pollInterval);
  }

  loadQuoteData() {
    this.quoteService.getQuoteById(this.quoteId).subscribe({
      next: (quote: QuoteDetails) => {
        this.quoteDetails = quote;
        this.isApproved = quote.status === 'APPROVED';

        this.customerForm.patchValue(
          {
            customerName: quote.customerName,
            customerCnpj: quote.customerCnpj,
          },
          { emitEvent: false },
        );

        this.vehicles = quote.vehicles.map((v: any) => ({
          licensePlate: v.licensePlate,
          modelName: v.modelName || 'Modelo não informado',
          fipeCode: v.fipeCode,
          yearId: v.yearId,
          coverages: v.coverages || [],
          calculatedPremium: v.calculatedPremium,
        }));

        this.isLoadingData = false;
      },
      error: (err) => {
        console.error('Erro ao carregar cotação:', err);
        alert(
          getApiErrorMessage(
            err,
            'Não foi possível carregar a cotação.',
          ),
        );
        this.router.navigate(['/quotes']);
      },
    });
  }

  resetCalculationState() {
    if (this.quoteDetails?.totalPremium || this.isApproved) {
      if (this.quoteDetails) {
        this.quoteDetails.totalPremium = null;
      }
      this.isApproved = false;
      console.log(
        'Cotação alterada! Prêmio invalidado, necessário recalcular.',
      );
    }
  }

  onCnpjInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, '');
    if (value.length > 14) value = value.slice(0, 14);
    value = value.replace(/^(\d{2})(\d)/, '$1.$2');
    value = value.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
    value = value.replace(/\.(\d{3})(\d)/, '.$1/$2');
    value = value.replace(/(\d{4})(\d)/, '$1-$2');
    input.value = value;
    this.customerForm
      .get('customerCnpj')
      ?.setValue(value, { emitEvent: false });
    this.resetCalculationState();
  }

  openAddVehicleDialog() {
    const dialogRef = this.dialog.open(QuoteVehicleDialogComponent, {
      width: '800px',
      maxWidth: '95vw',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((result: any) => {
      if (
        result &&
        result.vehicles &&
        result.vehicles.length > 0 &&
        !result.isEdit
      ) {
        this.vehicles = [...this.vehicles, ...result.vehicles];
        this.resetCalculationState();
      }
    });
  }

  editVehicle(index: number) {
    const dialogRef = this.dialog.open(QuoteVehicleDialogComponent, {
      width: '800px',
      maxWidth: '95vw',
      disableClose: true,
      data: {
        vehicle: this.vehicles[index],
        index: index,
      },
    });

    dialogRef.afterClosed().subscribe((result: any) => {
      if (
        result &&
        result.vehicles &&
        result.vehicles.length > 0 &&
        result.isEdit
      ) {
        this.vehicles[result.editIndex] = result.vehicles[0];
        this.vehicles = [...this.vehicles];
        this.resetCalculationState();
      }
    });
  }

  removeVehicle(index: number) {
    this.vehicles = this.vehicles.filter((_, i) => i !== index);
    this.resetCalculationState();
  }

  generateAIPitch() {
    if (!this.quoteDetails || !this.quoteDetails.totalPremium) return;

    this.isGeneratingPitch = true;
    this.salesPitch = '';

    this.quoteService.generateBrokerMessage(this.quoteId).subscribe({
      next: (response) => {
        this.salesPitch = response.message;
        this.isGeneratingPitch = false;
      },
      error: (err) => {
        console.error('Erro ao gerar mensagem com a IA:', err);
        this.salesPitch = getApiErrorMessage(
          err,
          'Não foi possível gerar a mensagem. Tente novamente.',
        );
        this.isGeneratingPitch = false;
      }
    });
  }

  onSubmit(shouldCalculate: boolean) {
    this.submitted = true;
    if (this.customerForm.invalid) {
      showFormErrors(this.customerForm, this.host.nativeElement);
    }
    if (this.customerForm.valid && this.vehicles.length > 0) {
      this.isSubmitting = true;
      const payload: CreateQuoteRequest = {
        customerName: this.customerForm.value.customerName,
        customerCnpj: this.customerForm.value.customerCnpj,
        brokerName: 'Corretor Logado',
        vehicles: this.vehicles,
      };

      if (shouldCalculate) {
        this.isCalculating = true;
        this.quoteService.calculateQuote(this.quoteId, payload).subscribe({
          next: () => {
            console.log('Cálculo enviado para a fila. Aguardando retorno...');
            this.startPollingFallback();
          },
          error: (err) => {
            console.error('Erro ao calcular:', err);
            alert(
              getApiErrorMessage(
                err,
                'Não foi possível calcular a cotação. Tente novamente em instantes.',
              ),
            );
            this.isSubmitting = false;
            this.isCalculating = false;
          },
        });
      } else {
        this.quoteService.updateQuote(this.quoteId, payload).subscribe({
          next: () => this.router.navigate(['/quotes']),
          error: (err) => {
            console.error('Erro ao atualizar:', err);
            alert(
              getApiErrorMessage(
                err,
                'Não foi possível salvar as alterações.',
              ),
            );
            this.isSubmitting = false;
          },
        });
      }
    }
  }

  onApproveQuote() {
    if (
      confirm('Confirma a aprovação desta cotação? A proposta será gerada.')
    ) {
      this.isActionProcessing = true;
      this.quoteService.approveQuote(this.quoteId).subscribe({
        next: () => {
          alert('Cotação aprovada com sucesso! O documento está sendo gerado.');
          this.loadQuoteData();
          this.isActionProcessing = false;
        },
        error: (err) => {
          console.error('Erro ao aprovar cotação', err);
          alert(
            getApiErrorMessage(
              err,
              'Não foi possível aprovar a cotação.',
            ),
          );
          this.isActionProcessing = false;
        },
      });
    }
  }

  onResendEmail() {
    this.isActionProcessing = true;
    this.quoteService.resendDocument(this.quoteId).subscribe({
      next: () => {
        alert(
          'Comando enviado! O e-mail com a proposta será reenviado em instantes.',
        );
        this.isActionProcessing = false;
      },
      error: (err) => {
        alert(
          getApiErrorMessage(
            err,
            'Não foi possível solicitar o reenvio da proposta.',
          ),
        );
        this.isActionProcessing = false;
      },
    });
  }

  onDownloadProposal() {
    this.isActionProcessing = true;
    this.quoteService.downloadProposal(this.quoteId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Proposta${this.quoteId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.isActionProcessing = false;
      },
      error: (err) => {
        alert(
          err.status === 404
            ? 'O PDF ainda não está disponível. Aguarde alguns instantes ou solicite o reenvio da proposta.'
            : getApiErrorMessage(err, 'Não foi possível baixar a proposta.'),
        );
        this.isActionProcessing = false;
      },
    });
  }

  startPollingFallback() {
    clearInterval(this.pollInterval);
    let attempts = 0;

    this.pollInterval = setInterval(() => {
      if (!this.isCalculating) {
        clearInterval(this.pollInterval);
        return;
      }

      if (attempts >= MAX_POLLING_ATTEMPTS) {
        clearInterval(this.pollInterval);
        this.isCalculating = false;
        this.isSubmitting = false;
        alert(
          'O cálculo está demorando mais que o esperado. Tente calcular novamente em instantes.',
        );
        return;
      }
      attempts++;

      this.quoteService.getQuoteById(this.quoteId).subscribe({
        next: (quote) => {
          if (quote.status === 'CALCULATED' || quote.status === 'APPROVED') {
            console.log('🔄 Fallback: O cálculo já terminou no backend!');
            this.isCalculating = false;
            this.isSubmitting = false;
            this.loadQuoteData();
            clearInterval(this.pollInterval);
          }
        },
      });
    }, POLLING_INTERVAL_MS);
  }
}
