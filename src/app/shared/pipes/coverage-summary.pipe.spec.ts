import { CoverageType } from '../../core/services/quote.service';
import { CoverageSummaryPipe } from './coverage-summary.pipe';

describe('CoverageSummaryPipe', () => {
  const pipe = new CoverageSummaryPipe();

  it('should describe the coverages in a fixed order', () => {
    expect(
      pipe.transform([
        { type: CoverageType.RCF_DM, fipePercentage: 0, limitAmount: 50000 },
        { type: CoverageType.CASCO, fipePercentage: 100, limitAmount: 0 },
      ]),
    ).toBe('Casco 100% da FIPE, danos materiais R$ 50.000');
  });

  it('should tell when there are no coverages', () => {
    expect(pipe.transform([])).toBe('Sem coberturas');
  });
});
