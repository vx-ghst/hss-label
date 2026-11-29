import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import { VisibleMediaObserver } from '../shared/media-viewport.testing';
import { provideRouter } from '@angular/router';
import type { Release } from '../core/release.model';
import { releaseDescription, resolveReleases } from '../core/releases';
import { ReleasePage } from './release';

const entry: Release = {
  id: 'essai',
  slug: 'essai',
  status: 'published',
  releaseState: 'upcoming',
  title: 'Une sortie',
  type: 'ep',
  label: '',
  description: 'Description FR',
  image: '',
  date: '2026-11-27',
  artistIds: [],
  featuredArtistIds: [],
  featured: true,
  sortOrder: 0,
  presaveUrl: 'https://too.fm/une-sortie',
  embedPresave: true,
  listenUrl: '',
  spotifyUrl: '',
  appleMusicUrl: '',
  previews: [],
  links: [],
  translations: {},
};

it('garde le catalogue public trié et accepte le repli FR sans traduction EN', () => {
  const { published, featured } = resolveReleases([
    { ...entry, id: 'b', date: '2026-11-28', featured: false },
    { ...entry, id: 'draft', status: 'draft', sortOrder: -1 },
    { ...entry, id: 'a', sortOrder: -1 },
    entry,
  ]);
  expect(published.map(({ id }) => id)).toEqual(['a', 'b', 'essai']);
  expect(featured.map(({ id }) => id)).toEqual(['a', 'essai']);
  expect(releaseDescription(entry, 'en')).toEqual({ text: 'Description FR', lang: 'fr' });
});

it('distingue le pré-save du mode disponible quelle que soit la date', () => {
  vi.stubGlobal('IntersectionObserver', VisibleMediaObserver);
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(ReleasePage);
  fixture.componentRef.setInput('slug', 'essai');
  const release = signal(entry);
  Object.assign(fixture.componentInstance, { release });
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  expect(root.querySelector('.release-kicker')?.textContent).toContain('Bientôt disponible');
  expect(root.querySelector('a[href="https://too.fm/une-sortie"]')).not.toBeNull();
  expect(root.querySelector('iframe, audio')).toBeNull();

  TestBed.inject(PrivacyConsent).save({ statistics: false, marketing: false, media: ['tooFm'] });
  fixture.detectChanges();
  fixture.detectChanges();
  expect(root.querySelector('iframe')?.src).toBe('https://too.fm/une-sortie');
  expect(root.querySelector('.presave-toggle')).toBeNull();
  TestBed.inject(PrivacyConsent).save({ statistics: false, marketing: false, media: [] });
  fixture.detectChanges();
  expect(root.querySelector('iframe')).toBeNull();
  root.querySelector<HTMLButtonElement>('.presave-toggle')!.click();
  fixture.detectChanges();
  fixture.detectChanges();
  expect(root.querySelector('iframe')?.src).toBe('https://too.fm/une-sortie');
  release.set({ ...entry, releaseState: 'available', listenUrl: 'https://too.fm/une-sortie' });
  fixture.detectChanges();
  expect(root.querySelector('.presave-toggle, iframe')).toBeNull();
  expect(root.querySelector('a[href="https://too.fm/une-sortie"]')?.textContent).toContain(
    'Toutes les plateformes',
  );
  expect(root.querySelector('.release-kicker')?.textContent).toContain('Disponible');
});

afterEach(() => {
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  vi.unstubAllGlobals();
});
