import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LicensePlateComponent } from './license-plate.component';

describe('LicensePlateComponent', () => {
  let fixture: ComponentFixture<LicensePlateComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LicensePlateComponent);
  });

  function show(plate: string): HTMLElement {
    fixture.componentRef.setInput('plate', plate);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('should tell the Mercosul plate from the old one', () => {
    expect(show('ABC-1234').textContent).toContain('ABC-1234');
    expect(fixture.nativeElement).not.toHaveClass('mercosul');

    expect(show('DEF-5G67').textContent).toContain('DEF5G67');
    expect(fixture.nativeElement).toHaveClass('mercosul');
  });
});
