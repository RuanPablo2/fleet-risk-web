import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj('AuthService', ['register']);
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show why the registration was refused', () => {
    spyOn(window, 'alert');
    spyOn(console, 'error');
    authService.register.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: {
              code: 'AUTH_422',
              message: 'This e-mail is already registered.',
            },
          }),
      ),
    );
    component.registerForm.setValue({
      name: 'Corretora Teste',
      cnpj: '11.111.111/0001-11',
      email: 'teste@example.com',
      password: 'abc12345',
    });

    component.onSubmit();

    expect(window.alert).toHaveBeenCalledOnceWith(
      'Este e-mail já está cadastrado.',
    );
  });

  it('should explain what is wrong in each field', () => {
    component.registerForm.setValue({
      name: '',
      cnpj: '11.111',
      email: 'abc',
      password: '123',
    });

    fixture.nativeElement.querySelector('button[type=submit]').click();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Preencha este campo.');
    expect(text).toContain('Digite os 14 números do CNPJ.');
    expect(text).toContain('Digite um e-mail válido');
    expect(text).toContain('Digite pelo menos 6 caracteres.');
    expect(authService.register).not.toHaveBeenCalled();
  });
});
