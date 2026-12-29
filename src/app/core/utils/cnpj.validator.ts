import { AbstractControl, ValidationErrors } from '@angular/forms';

const FIRST_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const SECOND_WEIGHTS = [6, ...FIRST_WEIGHTS];

export function cnpjFormatValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const digits = onlyDigits(control.value);
  return digits && digits.length !== 14 ? { cnpjIncomplete: true } : null;
}

export function cnpjValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const digits = onlyDigits(control.value);
  if (digits.length !== 14) return cnpjFormatValidator(control);

  const isValid =
    checkDigit(digits, FIRST_WEIGHTS) === Number(digits[12]) &&
    checkDigit(digits, SECOND_WEIGHTS) === Number(digits[13]);
  return isValid ? null : { cnpjInvalid: true };
}

function onlyDigits(value: string | null): string {
  return (value ?? '').replace(/\D/g, '');
}

function checkDigit(digits: string, weights: number[]): number {
  const sum = weights.reduce(
    (total, weight, i) => total + weight * Number(digits[i]),
    0,
  );
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}
