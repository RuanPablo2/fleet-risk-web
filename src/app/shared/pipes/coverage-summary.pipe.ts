import { Pipe, PipeTransform } from '@angular/core';

import {
  CoverageType,
  VehicleCoverageRequest,
} from '../../core/services/quote.service';

const COVERAGE_NAMES: Record<CoverageType, string> = {
  [CoverageType.CASCO]: 'casco',
  [CoverageType.RCF_DM]: 'danos materiais',
  [CoverageType.RCF_DC]: 'danos corporais',
  [CoverageType.RCF_DMO]: 'danos morais',
  [CoverageType.APP_MORTE]: 'morte ou invalidez',
  [CoverageType.APP_INVALIDEZ]: 'invalidez',
};

const COVERAGE_ORDER = Object.keys(COVERAGE_NAMES);

@Pipe({ name: 'coverageSummary', standalone: true })
export class CoverageSummaryPipe implements PipeTransform {
  transform(coverages: VehicleCoverageRequest[] | null | undefined): string {
    if (!coverages?.length) return 'Sem coberturas';

    const summary = [...coverages]
      .sort(
        (a, b) =>
          COVERAGE_ORDER.indexOf(a.type) - COVERAGE_ORDER.indexOf(b.type),
      )
      .map((coverage) => this.describe(coverage))
      .join(', ');

    return summary.charAt(0).toUpperCase() + summary.slice(1);
  }

  private describe(coverage: VehicleCoverageRequest): string {
    const name = COVERAGE_NAMES[coverage.type] ?? coverage.type;
    if (coverage.fipePercentage) {
      return `${name} ${coverage.fipePercentage.toLocaleString('pt-BR')}% da FIPE`;
    }
    if (coverage.limitAmount) {
      return `${name} R$ ${coverage.limitAmount.toLocaleString('pt-BR')}`;
    }
    return name;
  }
}
