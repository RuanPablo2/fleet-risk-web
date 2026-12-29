import { Component, ElementRef, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { NotificationService } from '../../../core/services/notification.service';
import { FieldErrorComponent } from '../../../shared/field-error/field-error.component';
import { showFormErrors } from '../../../core/utils/form-errors';
import { AuthLayoutComponent } from '../auth-layout/auth-layout.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, AuthLayoutComponent],
  templateUrl: './login.component.html',
  styleUrl: '../auth-form.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notifications = inject(NotificationService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit() {
    if (this.loginForm.invalid) {
      showFormErrors(this.loginForm, this.host.nativeElement);
    } else {
      this.authService.login(this.loginForm.value).subscribe({
        error: (err) => {
          console.error('🚨 Erro no login:', err);
          this.notifications.error(
            getApiErrorMessage(
              err,
              'Não foi possível entrar agora. Tente novamente em instantes.',
            ),
          );
        },
      });
    }
  }

  loginAsDemo() {
    this.loginForm.patchValue({
      email: 'demo@fleetrisk.com',
      password: 'demo@1234',
    });
    this.onSubmit();
  }
}
