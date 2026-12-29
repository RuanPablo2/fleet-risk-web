import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit() {
    if (this.loginForm.valid) {
      this.authService.login(this.loginForm.value).subscribe({
        next: () => {
          console.log('✅ Login efetuado com sucesso!');
        },
        error: (err) => {
          console.error('🚨 Erro no login:', err);
          alert(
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
