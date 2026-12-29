import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FleetBotComponent } from '../../shared/components/fleet-bot/fleet-bot.component';
import { AuthService } from '../services/auth.service';
import { LayoutComponent } from './layout.component';

@Component({ selector: 'app-fleet-bot', template: '' })
class FleetBotStubComponent {}

describe('LayoutComponent', () => {
  let component: LayoutComponent;
  let fixture: ComponentFixture<LayoutComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj('AuthService', ['logout']);
    await TestBed.configureTestingModule({
      imports: [LayoutComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    })
      .overrideComponent(LayoutComponent, {
        remove: { imports: [FleetBotComponent] },
        add: { imports: [FleetBotStubComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(LayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should log out when the button is clicked', () => {
    fixture.nativeElement.querySelector('.logout-button').click();

    expect(authService.logout).toHaveBeenCalledTimes(1);
  });
});
