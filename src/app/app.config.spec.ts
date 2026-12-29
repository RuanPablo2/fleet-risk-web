import { CurrencyPipe } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import { appConfig } from './app.config';

describe('appConfig', () => {
  it('should format money the Brazilian way', () => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, CurrencyPipe],
    });

    const formatted = TestBed.inject(CurrencyPipe).transform(7047.33, 'BRL');

    expect(formatted?.replace(/\s/g, ' ')).toBe('R$ 7.047,33');
  });
});
