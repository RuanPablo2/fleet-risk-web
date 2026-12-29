import { AbstractControl } from '@angular/forms';

export function showFormErrors(form: AbstractControl, host: HTMLElement) {
  form.markAllAsTouched();
  host
    .querySelector<HTMLElement>(
      'input.ng-invalid, select.ng-invalid, .field-invalid',
    )
    ?.focus();
}
