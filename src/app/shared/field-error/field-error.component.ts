import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

@Component({
  selector: 'app-field-error',
  standalone: true,
  template: '{{ message }}',
  styleUrl: './field-error.component.scss',
  host: { 'aria-live': 'polite' },
})
export class FieldErrorComponent {
  @Input({ required: true }) control!: AbstractControl | null;
  @Input() messages: Record<string, string> = {};

  get message(): string {
    if (!this.control?.touched || !this.control.errors) return '';

    const [key, details] = Object.entries(this.control.errors)[0];
    return this.messages[key] ?? this.defaultMessage(key, details);
  }

  private defaultMessage(key: string, details: any): string {
    switch (key) {
      case 'required':
        return 'Preencha este campo.';
      case 'email':
        return 'Digite um e-mail válido, como nome@empresa.com.';
      case 'minlength':
        return `Digite pelo menos ${details.requiredLength} caracteres.`;
      case 'cnpjIncomplete':
        return 'Digite os 14 números do CNPJ.';
      case 'cnpjInvalid':
        return 'CNPJ inválido. Confira os números.';
      default:
        return 'Confira este campo.';
    }
  }
}
