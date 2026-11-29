import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import { publishedReleases, releasesForArtist, resolveReleases } from '../core/releases';
import { VisibleMediaObserver } from '../shared/media-viewport.testing';
import { ArtistPage } from './artist';

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', VisibleMediaObserver);
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
});

afterEach(() => {
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(['hakim-le-medecin-legiste', 'baryton-makila', 'dr-reikai'])(
  'affiche le passage Radio Prima sur la fiche %s',
  (slug) => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-29T22:00:00+01:00'));
    const fixture = TestBed.createComponent(ArtistPage);
    fixture.componentRef.setInput('slug', slug);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const shows = root.querySelector('section[aria-labelledby="artist-shows-title"]');
    const event = shows?.querySelector('hss-show-card');
    expect(shows?.querySelector('h2')?.textContent).toBe('Événements à venir');
    expect(event?.querySelector('h3')?.textContent).toBe('Passage Radio à Radio Prima');
    expect(event?.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-14T18:00:00+01:00',
    );
    expect(event?.querySelector('time')?.textContent).toContain('18:00 (UTC+01:00)');
    expect(event?.textContent).toContain('Liège, Belgique');
    expect(event?.textContent).toContain('Annoncé');
    expect(event?.textContent).not.toContain('N/A');
    expect(event?.querySelector('a')).toBeNull();
  },
);

function applyMediaConsent() {
  TestBed.inject(PrivacyConsent).save({
    statistics: false,
    marketing: false,
    media: ['spotify', 'appleMusic'],
  });
}

it.each(['hakim-le-medecin-legiste', 'baryton-makila', 'dr-reikai'])(
  'affiche une seule fois la sortie commune sur %s',
  (slug) => {
    const fixture = TestBed.createComponent(ArtistPage);
    fixture.componentRef.setInput('slug', slug);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const gallery = root.querySelector('.artist-release-block')!;
    expect(gallery.querySelectorAll('.release-slide')).toHaveLength(1);
    expect(gallery.querySelector('.release-slide h3')?.textContent).toBe('Freestyle 1');
    expect(gallery.querySelectorAll('a[href="/releases/freestyle-1"]')).toHaveLength(1);
    expect(gallery.querySelector('time[datetime="2026-11-27"]')).not.toBeNull();
    expect(gallery.querySelector('.release-cover')).not.toBeNull();
    expect(gallery.querySelector('hss-release-artists')).not.toBeNull();
    expect(gallery.querySelector('.carousel-nav')).toBeNull();
    expect(gallery.querySelector('iframe')).toBeNull();

    applyMediaConsent();
    fixture.detectChanges();
    expect(gallery.querySelectorAll('.release-slide:not([inert]) iframe')).toHaveLength(2);
  },
);

it('respecte les associations, le tri éditorial et l’état actif avec plusieurs sorties', () => {
  const [first] = publishedReleases;
  const slug = 'hakim-le-medecin-legiste';
  const next = {
    ...first,
    id: 'collaboration',
    slug: 'collaboration',
    title: 'Collaboration',
    artistIds: [slug],
    featuredArtistIds: [slug],
    date: '2026-11-29',
    sortOrder: 1,
    spotifyUrl: 'https://open.spotify.com/track/326PsXVWuinhBQdYxXnyNU',
    appleMusicUrl: '',
  };
  const { published } = resolveReleases([
    next,
    { ...next, id: 'brouillon', status: 'draft' },
    { ...next, id: 'autre-artiste', artistIds: ['autre'], featuredArtistIds: [] },
    first,
  ]);
  const related = releasesForArtist(slug, published);
  expect(related.map(({ id }) => id)).toEqual([first.id, next.id]);

  const fixture = TestBed.createComponent(ArtistPage);
  fixture.componentRef.setInput('slug', slug);
  Object.assign(fixture.componentInstance, { relatedReleases: signal(related) });
  fixture.detectChanges();
  applyMediaConsent();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const gallery = root.querySelector('.artist-release-block')!;
  expect(gallery.querySelectorAll('.release-slide')).toHaveLength(2);
  expect(gallery.querySelectorAll('iframe')).toHaveLength(2);
  expect(gallery.querySelector('.release-slide[inert] iframe')).toBeNull();
  gallery.querySelector<HTMLElement>('.release-track')!.scrollTo = vi.fn();
  gallery.querySelector<HTMLButtonElement>('.carousel-nav button:last-of-type')!.click();
  fixture.detectChanges();
  expect(gallery.querySelector('.release-slide:not([inert]) h3')?.textContent).toBe(
    'Collaboration',
  );
  expect(gallery.querySelectorAll('iframe')).toHaveLength(1);
  expect(gallery.querySelector('.release-slide[inert] iframe')).toBeNull();
});

it('omet la section quand l’artiste ne possède aucune sortie publiée', () => {
  const fixture = TestBed.createComponent(ArtistPage);
  fixture.componentRef.setInput('slug', 'dr-reikai');
  Object.assign(fixture.componentInstance, { relatedReleases: signal([]) });
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  expect(root.querySelector('h1')?.textContent).toBe('Dr Reikai');
  expect(root.querySelector('.artist-release-block')).toBeNull();
});
