import { HttpErrorResponse } from '@angular/common/http';

const MESSAGES_BY_TEXT: Record<string, string> = {
  'This e-mail is already registered.': 'Este e-mail já está cadastrado.',
  'This CNPJ is already registered.': 'Este CNPJ já está cadastrado.',
  'Vehicle must have at least one selected coverage.':
    'Selecione pelo menos uma cobertura para cada veículo.',
  'To select Moral Damages (DMO), you must also select Material Damages (DM) and Bodily Injury (DC).':
    'Para contratar danos morais, inclua também danos materiais e danos corporais.',
  'Cannot approve a quote that is not in CALCULATED status.':
    'Só é possível aprovar uma cotação já calculada.',
  'Cannot resend document for a quote that is not APPROVED.':
    'Só é possível reenviar a proposta de uma cotação aprovada.',
};

const MESSAGES_BY_CODE: Record<string, string> = {
  AUTH_401: 'E-mail ou senha incorretos.',
  VALIDATION_ERROR: 'Confira os campos preenchidos.',
  QUOTE_404: 'Cotação não encontrada.',
  VEHICLE_404: 'Veículo não encontrado na Tabela FIPE.',
  YEAR_404: 'Nenhum ano encontrado para este modelo na Tabela FIPE.',
  FIPE_502:
    'A Tabela FIPE está indisponível no momento. Tente novamente em alguns minutos.',
};

const MESSAGES_BY_STATUS: Record<number, string> = {
  0: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  401: 'Sua sessão expirou. Saia e entre novamente.',
  403: 'Você não tem permissão para acessar estes dados.',
};

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;

  return (
    MESSAGES_BY_TEXT[error.error?.message] ??
    MESSAGES_BY_CODE[error.error?.code] ??
    MESSAGES_BY_STATUS[error.status] ??
    fallback
  );
}
