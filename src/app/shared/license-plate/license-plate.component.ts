import { Component, Input } from '@angular/core';

const MERCOSUL_PLATE = /^[A-Z]{3}-?\d[A-Z]\d{2}$/;

@Component({
  selector: 'app-license-plate',
  standalone: true,
  template: `<span class="country" aria-hidden="true">BRASIL</span>{{ text }}`,
  styleUrl: './license-plate.component.scss',
  host: { '[class.mercosul]': 'isMercosul' },
})
export class LicensePlateComponent {
  @Input({ required: true }) plate!: string;

  get isMercosul(): boolean {
    return MERCOSUL_PLATE.test(this.plate);
  }

  get text(): string {
    return this.isMercosul ? this.plate.replace('-', '') : this.plate;
  }
}
