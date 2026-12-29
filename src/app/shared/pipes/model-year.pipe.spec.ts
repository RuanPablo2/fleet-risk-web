import { ModelYearPipe } from './model-year.pipe';

describe('ModelYearPipe', () => {
  const pipe = new ModelYearPipe();

  it('should hide the fuel code', () => {
    expect(pipe.transform('2019-5')).toBe('2019');
  });

  it('should name brand new vehicles', () => {
    expect(pipe.transform('32000-1')).toBe('Zero km');
  });
});
