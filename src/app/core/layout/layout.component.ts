import { Component, computed, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { readTokenProfile } from '../utils/token-profile';
import { AuthService } from '../services/auth.service';
import { FleetBotComponent } from '../../shared/components/fleet-bot/fleet-bot.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    MatMenuModule,
    FleetBotComponent,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  private authService = inject(AuthService);

  profile = computed(() =>
    readTokenProfile(this.authService.currentUserToken()),
  );

  logout() {
    this.authService.logout();
  }
}
