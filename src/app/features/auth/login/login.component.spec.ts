import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    notifications = jasmine.createSpyObj('NotificationService', [
      'success',
      'error',
    ]);
    authService = jasmine.createSpyObj('AuthService', ['login']);
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: NotificationService, useValue: notifications },
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should log in with the demo account', () => {
    authService.login.and.returnValue(of({ token: 'token' }));

    fixture.nativeElement.querySelector('.demo-button').click();

    expect(authService.login).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ email: 'demo@fleetrisk.com' }),
    );
  });

  it('should show when the credentials are wrong', () => {
    spyOn(console, 'error');
    authService.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 401, error: { code: 'AUTH_401' } }),
      ),
    );
    component.loginForm.setValue({
      email: 'teste@example.com',
      password: 'abc12345',
    });

    component.onSubmit();

    expect(notifications.error).toHaveBeenCalledOnceWith(
      'E-mail ou senha incorretos.',
    );
  });

  it('should only show errors after the field is left', () => {
    const email = fixture.nativeElement.querySelector('input[type=email]');
    email.value = 'abc';
    email.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('e-mail válido');

    email.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('e-mail válido');
  });
});
