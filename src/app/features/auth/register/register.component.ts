import { Component, ElementRef, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { NotificationService } from '../../../core/services/notification.service';
import { cnpjFormatValidator } from '../../../core/utils/cnpj.validator';
import { FieldErrorComponent } from '../../../shared/field-error/field-error.component';
import { showFormErrors } from '../../../core/utils/form-errors';
import { AuthLayoutComponent } from '../auth-layout/auth-layout.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, AuthLayoutComponent],
  templateUrl: './register.component.html',
  styleUrl: '../auth-form.scss',
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notifications = inject(NotificationService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private router = inject(Router);

  registerForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    cnpj: [
      '',
      [
        Validators.required,
        cnpjFormatValidator,
      ],
    ],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onCnpjInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    value = value.replace(/\D/g, '');

    if (value.length > 14) {
      value = value.substring(0, 14);
    }

    if (value.length > 12) {
      value = value.replace(
        /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/,
        '$1.$2.$3/$4-$5',
      );
    } else if (value.length > 8) {
      value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{1,4}).*/, '$1.$2.$3/$4');
    } else if (value.length > 5) {
      value = value.replace(/^(\d{2})(\d{3})(\d{1,3}).*/, '$1.$2.$3');
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d{1,3}).*/, '$1.$2');
    }

    input.value = value;
    this.registerForm.get('cnpj')?.setValue(value, { emitEvent: false });
  }

  onSubmit() {
    if (this.registerForm.invalid) {
      showFormErrors(this.registerForm, this.host.nativeElement);
    } else {
      const formValue = this.registerForm.value;

      const payload = {
        brokerName: formValue.name,
        cnpj: formValue.cnpj.replace(/\D/g, ''),
        email: formValue.email,
        password: formValue.password,
      };

      this.authService.register(payload).subscribe({
        next: () => {
          this.notifications.success('Conta criada com sucesso! Faça o login.');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          console.error('🚨 Erro ao registrar:', err);
          this.notifications.error(
            getApiErrorMessage(
              err,
              'Não foi possível criar a conta agora. Tente novamente em instantes.',
            ),
          );
        },
      });
    }
  }
}
