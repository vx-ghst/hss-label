import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import { featuredReleases } from '../core/releases';
import { Home } from '../home/home';
import { VisibleMediaObserver } from './media-viewport.testing';
import { ReleasePlatformPlayer } from './release-platform-player';
import { ReleasePreviewPlayer } from './release-preview-player';

const spotifyUrl = 'https://open.spotify.com/album/4zKj7Q8J3R9lj8MqWmSqCa';
const appleMusicUrl = 'https://music.apple.com/be/album/freestyle-1-single/6829084269';
const release = {
  id: 'freestyle-1',
  title: 'Freestyle 1',
  type: 'single',
  image: '/media/uploads/freestyle-1-cover.jpg',
  spotifyUrl,
  appleMusicUrl,
};

describe('lecteurs de sorties', () => {
  beforeEach(() => vi.stubGlobal('IntersectionObserver', VisibleMediaObserver));

  afterEach(() => {
    localStorage.removeItem(CONSENT_STORAGE_KEY);
    vi.unstubAllGlobals();
  });

  it('monte chaque lecteur séparément et conserve les deux liens en cas d’échec', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', release);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('iframe')).toBeNull();
    expect(root.querySelector('.align-platforms')).toBeNull();
    expect(
      Array.from(
        root.querySelectorAll<HTMLAnchorElement>('.platform-actions a'),
        (link) => link.href,
      ),
    ).toEqual([spotifyUrl, appleMusicUrl]);

    const spotify = root.querySelector<HTMLElement>('[data-platform="spotify"]')!;
    const apple = root.querySelector<HTMLElement>('[data-platform="appleMusic"]')!;
    expect(spotify.querySelector('button')?.textContent?.trim()).toBe(
      'Autoriser le lecteur Spotify',
    );
    expect(apple.querySelector('button')?.textContent?.trim()).toBe(
      'Autoriser le lecteur Apple Music',
    );
    expect(spotify.querySelector('img')?.getAttribute('src')).toBe(release.image);
    expect(spotify.querySelector('hss-embed-privacy-notice')?.textContent).toContain('cookies');
    expect(apple.querySelector('hss-embed-privacy-notice a')?.getAttribute('href')).toContain(
      '/apple-music/',
    );
    spotify.querySelector('button')!.click();
    fixture.detectChanges();
    expect(new URL(spotify.querySelector('iframe')!.src).hostname).toBe('open.spotify.com');
    expect(apple.querySelector('iframe')).toBeNull();
    expect(root.querySelector('.align-platforms')).toBeNull();

    apple.querySelector('button')!.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(2);
    expect(new URL(apple.querySelector('iframe')!.src).hostname).toBe('embed.music.apple.com');
    expect(spotify.querySelector('iframe')?.height).toBe('152');
    expect(apple.querySelector('iframe')?.height).toBe('175');
    expect(root.querySelector('.align-platforms')).not.toBeNull();
    expect(apple.querySelector('iframe')?.src).toContain('?i=6829084277');
    expect(apple.querySelector('.fallback')).toBeNull();

    apple.querySelector('iframe')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(apple.querySelector('iframe')).toBeNull();
    expect(root.querySelector('.align-platforms')).toBeNull();
    expect(apple.querySelector('[role="status"]')).not.toBeNull();
    expect(spotify.querySelector('iframe')).not.toBeNull();
    expect(root.querySelectorAll('.platform-actions a')).toHaveLength(2);
    apple.querySelector('button')!.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(2);
  });

  it('garde des cartes de hauteurs indépendantes pour des lecteurs de tailles très différentes', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', {
      ...release,
      appleMusicUrl: 'https://music.apple.com/be/album/album-test/123456',
    });
    fixture.detectChanges();
    TestBed.inject(PrivacyConsent).save({
      statistics: false,
      marketing: false,
      media: ['spotify', 'appleMusic'],
    });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.align-platforms')).toBeNull();
    expect(Array.from(root.querySelectorAll('iframe'), (iframe) => iframe.height)).toEqual([
      '152',
      '450',
    ]);
  });

  it('monte uniquement les lecteurs de la sortie visible et active, puis démonte au retrait', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', release);
    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const consent = TestBed.inject(PrivacyConsent);
    consent.save({ statistics: false, marketing: false, media: ['spotify', 'appleMusic'] });
    const apple = root.querySelector('[data-platform="appleMusic"] .platform-slot')!;
    VisibleMediaObserver.setVisible(apple, false);
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(0);

    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(1);
    expect(apple.querySelector('iframe')).toBeNull();
    VisibleMediaObserver.setVisible(apple, true);
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(2);

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(0);
    fixture.componentRef.setInput('active', true);
    consent.save({ statistics: false, marketing: false, media: [] });
    fixture.detectChanges();
    expect(root.querySelector('iframe')).toBeNull();
  });

  it('masque les plateformes non configurées ou invalides', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', {
      ...release,
      spotifyUrl: 'https://example.org/embed',
      appleMusicUrl: '',
    });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('iframe, button, a')).toBeNull();
  });

  it('monte les lecteurs de la sortie active lors d’un changement de diapositive à l’accueil', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Home);
    const [first] = featuredReleases;
    const nextSpotifyId = '326PsXVWuinhBQdYxXnyNU';
    Object.assign(fixture.componentInstance, {
      releases: [
        first,
        {
          ...first,
          id: 'test-next-release',
          slug: 'test-next-release',
          spotifyUrl: `https://open.spotify.com/track/${nextSpotifyId}`,
          appleMusicUrl: '',
        },
      ],
    });
    fixture.detectChanges();
    TestBed.inject(PrivacyConsent).save({
      statistics: false,
      marketing: false,
      media: ['spotify', 'appleMusic'],
    });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const track = root.querySelector<HTMLElement>('.release-track')!;
    track.scrollTo = vi.fn();
    expect(track.querySelectorAll('.release-slide')).toHaveLength(2);
    expect(track.querySelectorAll('iframe')).toHaveLength(2);
    expect(track.querySelector('.release-slide[inert] iframe')).toBeNull();
    root.querySelector<HTMLButtonElement>('#releases .carousel-nav button:last-of-type')!.click();
    fixture.detectChanges();
    expect(track.querySelectorAll('iframe')).toHaveLength(1);
    expect(track.querySelector('iframe')?.src).toContain(`/embed/track/${nextSpotifyId}`);
    expect(track.querySelector('.release-slide[inert] iframe')).toBeNull();
  });

  it('utilise uniquement les extraits renseignés et démarre sur un clic', () => {
    const fixture = TestBed.createComponent(ReleasePreviewPlayer);
    fixture.componentRef.setInput('previews', []);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('audio')).toBeNull();
    fixture.componentRef.setInput('previews', [{ title: 'Extrait', file: '/media/extrait.mp3' }]);
    fixture.detectChanges();
    const media = root.querySelector('audio')!;
    const play = vi.spyOn(media, 'play').mockResolvedValue(undefined);
    expect(media.autoplay).toBe(false);
    expect(media.preload).toBe('none');
    expect(media.getAttribute('src')).toBe('/media/extrait.mp3');
    expect(play).not.toHaveBeenCalled();
    root.querySelector('button')!.click();
    expect(play).toHaveBeenCalledOnce();
    media.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('[role="status"]')).not.toBeNull();
  });
});
