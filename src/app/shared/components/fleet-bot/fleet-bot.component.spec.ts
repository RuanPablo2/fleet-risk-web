import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FleetBotComponent } from './fleet-bot.component';

describe('FleetBotComponent', () => {
  let fixture: ComponentFixture<FleetBotComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetBotComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FleetBotComponent);
  });

  it('should add the chat scripts to the page', () => {
    const appendChild = spyOn(document.body, 'appendChild');

    fixture.detectChanges();

    const scripts = appendChild.calls
      .allArgs()
      .map(([node]) => node as unknown as HTMLScriptElement);
    expect(scripts.length).toBe(2);
    expect(scripts[0].text).toContain('chatbaseConfig');
    expect(scripts[1].src).toBe('https://www.chatbase.co/embed.min.js');
  });
});
