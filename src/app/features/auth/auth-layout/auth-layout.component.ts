import { Component } from '@angular/core';

import { LicensePlateComponent } from '../../../shared/license-plate/license-plate.component';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [LicensePlateComponent],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {
  readonly sampleVehicles = [
    { plate: 'ABC-1234', model: 'HB20 Unique 1.0', premium: 'R$ 6.568,12' },
    { plate: 'DEF-5G67', model: 'KWID Intense 1.0', premium: 'R$ 3.828,56' },
    { plate: 'GHI-4321', model: 'Punto Essence 1.6', premium: 'R$ 4.083,74' },
  ];
}
