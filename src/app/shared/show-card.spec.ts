import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../core/language.service';
import type { Show } from '../core/show.model';
import { ShowCard } from './show-card';

const show: Show = {
  id: 'radio-test',
  slug: 'radio-test',
  status: 'published',
  title: 'Émission de radio',
  startsAt: '2026-12-14T23:30:00-05:00',
  venue: 'Studio',
  city: 'Montréal',
  country: 'Canada',
  artistIds: ['baryton-makila'],
  eventStatus: 'sold_out',
  ticketUrl: 'https://example.com/tickets',
  translations: { en: { title: 'Radio broadcast' } },
};

afterEach(() => {
  localStorage.removeItem(LANGUAGE_STORAGE_KEY);
  document.documentElement.lang = 'fr';
});

it('affiche le lieu, l’heure locale et la billetterie avec le titre et l’état traduits', () => {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(ShowCard);
  fixture.componentRef.setInput('show', show);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  expect(root.textContent).toContain('Studio · Montréal, Canada');
  expect(root.textContent).toContain('Complet');
  expect(root.querySelector('a')?.textContent).toBe('Billetterie');

  TestBed.inject(LanguageService).select('en');
  fixture.detectChanges();
  expect(root.querySelector('h3')?.textContent).toBe('Radio broadcast');
  expect(root.querySelector('h3')?.getAttribute('lang')).toBe('en');
  expect(root.querySelector('time')?.textContent).toMatch(/14 Dec 2026.*23:30 \(UTC-05:00\)/);
  expect(root.textContent).toContain('Sold out');
  expect(root.querySelector('a')?.textContent).toBe('Tickets');
  expect(root.querySelector('a')?.getAttribute('href')).toBe(show.ticketUrl);

  fixture.componentRef.setInput('show', {
    ...show,
    ticketUrl: undefined,
    eventStatus: 'cancelled',
  });
  fixture.detectChanges();
  expect(root.textContent).toContain('Cancelled');
  expect(root.querySelector('a')).toBeNull();
});
