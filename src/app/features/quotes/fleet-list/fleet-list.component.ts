import { CurrencyPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { VehicleQuote } from '../../../core/services/quote.service';
import { LicensePlateComponent } from '../../../shared/license-plate/license-plate.component';
import { CoverageSummaryPipe } from '../../../shared/pipes/coverage-summary.pipe';
import { ModelYearPipe } from '../../../shared/pipes/model-year.pipe';

export interface FleetVehicle extends VehicleQuote {
  calculatedPremium?: number | null;
}

@Component({
  selector: 'app-fleet-list',
  standalone: true,
  imports: [
    CurrencyPipe,
    LicensePlateComponent,
    CoverageSummaryPipe,
    ModelYearPipe,
  ],
  templateUrl: './fleet-list.component.html',
  styleUrl: './fleet-list.component.scss',
})
export class FleetListComponent {
  @Input({ required: true }) vehicles!: FleetVehicle[];
  @Output() edit = new EventEmitter<number>();
  @Output() remove = new EventEmitter<number>();
}
