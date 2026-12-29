import { HttpErrorResponse } from '@angular/common/http';

import { getApiErrorMessage } from './api-error';

describe('getApiErrorMessage', () => {
  const failure = (status: number, error?: unknown) =>
    new HttpErrorResponse({ status, error });

  it('should tell apart errors that share the same code', () => {
    expect(
      getApiErrorMessage(
        failure(422, {
          code: 'AUTH_422',
          message: 'This e-mail is already registered.',
        }),
        'padrão',
      ),
    ).toBe('Este e-mail já está cadastrado.');
    expect(
      getApiErrorMessage(
        failure(422, {
          code: 'AUTH_422',
          message: 'This CNPJ is already registered.',
        }),
        'padrão',
      ),
    ).toBe('Este CNPJ já está cadastrado.');
  });

  it('should translate by code when the message varies', () => {
    expect(
      getApiErrorMessage(
        failure(502, {
          code: 'FIPE_502',
          message: 'FIPE value unavailable for vehicle 001. Try again later.',
        }),
        'padrão',
      ),
    ).toContain('Tabela FIPE');
  });

  it('should not confuse wrong credentials with an expired session', () => {
    expect(
      getApiErrorMessage(failure(401, { code: 'AUTH_401' }), 'padrão'),
    ).toBe('E-mail ou senha incorretos.');
    expect(getApiErrorMessage(failure(401), 'padrão')).toContain('sessão');
  });

  it('should report connection failures', () => {
    expect(
      getApiErrorMessage(failure(0, new ProgressEvent('error')), 'padrão'),
    ).toContain('conectar ao servidor');
  });

  it('should use the fallback for unknown errors', () => {
    expect(
      getApiErrorMessage(
        failure(500, { code: 'INTERNAL_SERVER_ERROR', message: 'x' }),
        'padrão',
      ),
    ).toBe('padrão');
    expect(getApiErrorMessage(failure(503, null), 'padrão')).toBe('padrão');
    expect(getApiErrorMessage(new Error('x'), 'padrão')).toBe('padrão');
  });
});
