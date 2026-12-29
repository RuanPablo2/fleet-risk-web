import {
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CurrencyPipe } from '@angular/common';

import {
  QuoteService,
  CreateQuoteRequest,
  QuoteDetails,
} from '../../../core/services/quote.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { ModelYearPipe } from '../../../shared/pipes/model-year.pipe';
import { NotificationService } from '../../../core/services/notification.service';
import { FieldErrorComponent } from '../../../shared/field-error/field-error.component';
import { showFormErrors } from '../../../core/utils/form-errors';
import { cnpjValidator } from '../../../core/utils/cnpj.validator';

import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../shared/confirm-dialog/confirm-dialog.component';
import { QuoteVehicleDialogComponent } from '../quote-vehicle-dialog/quote-vehicle-dialog.component';

const POLLING_INTERVAL_MS = 3000;
const MAX_POLLING_ATTEMPTS = 20;

type CalculationStep = 'sending' | 'calculating' | 'done';

const CALCULATION_STEPS: { id: CalculationStep; label: string }[] = [
  { id: 'sending', label: 'Enviar a frota' },
  { id: 'calculating', label: 'Calcular o prêmio' },
  { id: 'done', label: 'Prêmio pronto' },
];

@Component({
  selector: 'app-quote-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FieldErrorComponent,
    RouterLink,
    MatStepperModule,
    MatButtonModule,
    MatTooltipModule,
    ModelYearPipe,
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
  private notifications = inject(NotificationService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private websocketService = inject(WebsocketService);
  private dialog = inject(MatDialog);
  private clipboard = inject(Clipboard);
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
  needsRecalculation = false;
  calculationStep: CalculationStep | null = null;
  readonly calculationSteps = CALCULATION_STEPS;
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

  @ViewChild('calculationProgress')
  set calculationProgress(element: ElementRef<HTMLElement> | undefined) {
    element?.nativeElement.scrollIntoView({ block: 'center' });
  }

  get status(): { label: string; cssClass: string } {
    if (this.isCalculating) {
      return { label: 'Calculando', cssClass: 'status-calculated' };
    }
    if (this.needsRecalculation) {
      return { label: 'Precisa recalcular', cssClass: 'status-changed' };
    }
    if (this.isApproved) {
      return { label: 'Aprovado', cssClass: 'status-approved' };
    }
    if (this.quoteDetails?.totalPremium) {
      return { label: 'Calculado', cssClass: 'status-calculated' };
    }
    return { label: 'Pendente', cssClass: 'status-pending' };
  }

  get whatsappUrl(): string {
    return `https://wa.me/?text=${encodeURIComponent(this.salesPitch)}`;
  }

  stepState(index: number): 'done' | 'current' | 'waiting' {
    const current = CALCULATION_STEPS.findIndex(
      (step) => step.id === this.calculationStep,
    );
    if (index < current || this.calculationStep === 'done') return 'done';
    return index === current ? 'current' : 'waiting';
  }

  ngOnInit() {
    this.quoteId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadQuoteData();

    if (history.state && history.state.isCalculating) {
      this.isCalculating = true;
      this.isSubmitting = true;
      this.calculationStep = 'calculating';
      this.startPollingFallback();
    }

    this.customerForm.valueChanges.subscribe(() => {
      this.resetCalculationState();
    });

    this.websocketService.watchQuoteStatus(this.quoteId).subscribe((status) => {
      if (status !== 'CALCULATED') return;

      if (this.isCalculating) {
        this.checkCalculation();
      } else {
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
        this.needsRecalculation = false;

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
        this.notifications.error(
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
      this.needsRecalculation = true;
      this.vehicles = this.vehicles.map((vehicle) => ({
        ...vehicle,
        calculatedPremium: null,
      }));
      this.calculationStep = null;
      this.salesPitch = '';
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
        this.notifications.error(
          getApiErrorMessage(
            err,
            'Não foi possível gerar a mensagem. Tente novamente.',
          ),
        );
        this.isGeneratingPitch = false;
      }
    });
  }

  copyPitch() {
    if (this.clipboard.copy(this.salesPitch)) {
      this.notifications.success('Mensagem copiada.');
    } else {
      this.notifications.error(
        'Não foi possível copiar. Selecione o texto e copie manualmente.',
      );
    }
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
        this.calculationStep = 'sending';
        this.salesPitch = '';
        this.quoteService.calculateQuote(this.quoteId, payload).subscribe({
          next: () => {
            this.calculationStep = 'calculating';
            this.startPollingFallback();
          },
          error: (err) => {
            console.error('Erro ao calcular:', err);
            this.notifications.error(
              getApiErrorMessage(
                err,
                'Não foi possível calcular a cotação. Tente novamente em instantes.',
              ),
            );
            this.stopCalculation();
          },
        });
      } else {
        this.quoteService.updateQuote(this.quoteId, payload).subscribe({
          next: () => this.router.navigate(['/quotes']),
          error: (err) => {
            console.error('Erro ao atualizar:', err);
            this.notifications.error(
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
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
        ConfirmDialogComponent,
        {
          width: '440px',
          maxWidth: '95vw',
          data: {
            title: `Aprovar a cotação #${this.quoteId}?`,
            message:
              'A proposta em PDF será gerada e enviada para o seu e-mail.',
            confirmLabel: 'Aprovar',
          },
        },
      )
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.approveQuote();
      });
  }

  private approveQuote() {
    this.isActionProcessing = true;
    this.quoteService.approveQuote(this.quoteId).subscribe({
      next: () => {
        this.notifications.success(
          'Cotação aprovada! A proposta será enviada para o seu e-mail.',
        );
        this.calculationStep = null;
        this.loadQuoteData();
        this.isActionProcessing = false;
      },
      error: (err) => {
        console.error('Erro ao aprovar cotação', err);
        this.notifications.error(
          getApiErrorMessage(err, 'Não foi possível aprovar a cotação.'),
        );
        this.isActionProcessing = false;
      },
    });
  }

  onResendEmail() {
    this.isActionProcessing = true;
    this.quoteService.resendDocument(this.quoteId).subscribe({
      next: () => {
        this.notifications.success(
          'A proposta será reenviada para o seu e-mail em instantes.',
        );
        this.isActionProcessing = false;
      },
      error: (err) => {
        this.notifications.error(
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
        this.notifications.error(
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
        this.stopCalculation();
        this.notifications.error(
          'O cálculo está demorando mais que o esperado. Tente calcular novamente em instantes.',
        );
        return;
      }
      attempts++;
      this.checkCalculation();
    }, POLLING_INTERVAL_MS);
  }

  private checkCalculation() {
    if (this.calculationStep !== 'calculating') return;

    this.quoteService.getQuoteById(this.quoteId).subscribe({
      next: (quote) => {
        const isReady =
          quote.status === 'CALCULATED' || quote.status === 'APPROVED';
        if (!isReady || this.calculationStep !== 'calculating') return;

        this.stopCalculation();
        this.calculationStep = 'done';
        this.loadQuoteData();
      },
    });
  }

  private stopCalculation() {
    clearInterval(this.pollInterval);
    this.isCalculating = false;
    this.isSubmitting = false;
    this.calculationStep = null;
  }
}
