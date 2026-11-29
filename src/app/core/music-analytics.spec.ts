import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { vi } from 'vitest';
import { App } from '../app';
import { routes } from '../app.routes';
import { VisibleMediaObserver } from '../shared/media-viewport.testing';
import { ANALYTICS_SETTINGS } from './analytics-settings';
import { publishedArtists } from './artists';
import { LANGUAGE_STORAGE_KEY, LanguageService } from './language.service';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from './privacy-consent.service';
import { publishedReleases } from './releases';

const ga4Id = 'G-TEST123456';
const metaId = '1234567890';
const optOut = `ga-disable-${ga4Id}`;
const gaWindow = window as Window & { dataLayer?: IArguments[]; [optOut]?: boolean };
const artist = publishedArtists[0];
const release = publishedReleases[0];

describe('Consentement et mesure HSS', () => {
  let fixture: ComponentFixture<App>;
  let app: HTMLElement;
  let consent: PrivacyConsent;
  let router: Router;
  let pixels: URL[];

  const googleScript = () => document.querySelector<HTMLScriptElement>('script[src*="/gtag/js"]');
  const googleCommands = () => gaWindow.dataLayer?.map((command) => Array.from(command)) ?? [];
  const googleEvents = () => googleCommands().filter(([command]) => command === 'event');
  const metaEvents = () => pixels.map(({ searchParams }) => searchParams.get('ev'));

  async function setup(statistics = ga4Id, marketing = metaId) {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        {
          provide: ANALYTICS_SETTINGS,
          useValue: { ga4Id: statistics, metaId: marketing, consentDays: 30 },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(App);
    app = fixture.nativeElement;
    consent = TestBed.inject(PrivacyConsent);
    router = TestBed.inject(Router);
    await navigate(`/artistes/${artist.slug}?private=personal#fragment`);
  }

  async function navigate(url: string) {
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function linkClick(href: string, presave = false) {
    const link = document.createElement('a');
    link.href = href;
    if (presave) link.setAttribute('data-presave', '');
    const icon = document.createElement('span');
    link.append(icon);
    app.append(link);
    document.addEventListener('click', (event) => event.preventDefault(), { once: true });
    icon.click();
    link.remove();
  }

  beforeEach(() => {
    pixels = [];
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
          this.dispatchEvent(new Event('close'));
        },
      },
    });
    vi.spyOn(HTMLImageElement.prototype, 'src', 'set').mockImplementation((src) => {
      if (src.startsWith('https://www.facebook.com/tr?')) pixels.push(new URL(src));
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    googleScript()?.remove();
    delete gaWindow.dataLayer;
    delete gaWindow[optOut];
    localStorage.removeItem(CONSENT_STORAGE_KEY);
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.documentElement.lang = 'fr';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ne charge aucun suivi avant choix ou après un refus, en FR et EN', async () => {
    await setup();
    expect(app.querySelector('#privacy-preferences[open]')?.textContent).toContain('Tout refuser');
    expect(app.querySelector('footer button')?.textContent).toContain(
      'Préférences de confidentialité',
    );
    linkClick('https://open.spotify.com/artist/test');
    expect(googleScript()).toBeNull();
    expect(metaEvents()).toEqual([]);
    TestBed.inject(LanguageService).select('en');
    fixture.detectChanges();
    expect(app.querySelector('#privacy-preferences[open]')?.textContent).toContain('Customize');
    expect(app.querySelector('footer button')?.textContent).toContain('Privacy preferences');
    app.querySelectorAll<HTMLButtonElement>('#privacy-preferences .actions button')[1].click();
    await navigate('/confidentialite');
    expect(app.querySelector('main h2')?.textContent).toBe('Data controller');
    expect(app.querySelector('#privacy-preferences[open]')).toBeNull();
    expect(JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY)!)).toMatchObject({
      statistics: false,
      marketing: false,
    });
    expect(googleScript()).toBeNull();
    expect(metaEvents()).toEqual([]);
  });

  it('ferme la fenêtre sans consentement et conserve un choix limité depuis le pied de page', async () => {
    await setup('', '');
    const modal = app.querySelector<HTMLDialogElement>('#privacy-preferences')!;
    expect(modal.open).toBe(true);
    expect(modal.querySelector('h2')?.textContent).toContain('Votre confidentialité');
    expect(document.activeElement).toBe(modal.querySelector('h2'));
    modal.querySelector<HTMLButtonElement>('.dialog-tools > button')!.click();
    expect(modal.open).toBe(false);
    expect(consent.choice()).toBeNull();
    await navigate('/confidentialite');
    expect(modal.open).toBe(false);
    const trigger = app.querySelector<HTMLButtonElement>('footer button')!;
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    const providers = modal.querySelectorAll<HTMLInputElement>('.provider-choice input');
    expect(providers).toHaveLength(5);
    expect(Array.from(providers, ({ checked }) => checked)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    providers[0].click();
    providers[1].click();
    modal.querySelector<HTMLButtonElement>('.actions button:last-child')!.click();
    fixture.detectChanges();
    expect(consent.choice()?.media).toEqual(['spotify', 'appleMusic']);
    expect(consent.allowsMedia('youtube')).toBe(false);
    expect(consent.allowsMedia('beatstars')).toBe(false);
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    fixture.detectChanges();
    expect(
      Array.from(
        modal.querySelectorAll<HTMLInputElement>('.provider-choice input'),
        ({ checked }) => checked,
      ),
    ).toEqual([true, true, false, false, false]);
  });

  it('autorise GA4 seul et compte une seule page vue par route canonique', async () => {
    await setup();
    consent.save({ statistics: true, marketing: false });
    expect(googleScript()?.src).toBe(`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`);
    expect(googleCommands()).toEqual([]);
    googleScript()?.dispatchEvent(new Event('load'));
    expect(googleCommands().filter(([command]) => command === 'consent')).toEqual([
      [
        'consent',
        'default',
        {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'denied',
        },
      ],
      [
        'consent',
        'update',
        {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'granted',
        },
      ],
    ]);
    expect(googleCommands().find(([command]) => command === 'config')?.[2]).toMatchObject({
      send_page_view: false,
    });

    await navigate(`/artistes/${artist.slug}#different`);
    await navigate(`/releases/${release.slug}?email=private`);
    await navigate(`/releases/${release.slug}#listen`);
    linkClick('https://open.spotify.com/track/test?email=private');
    linkClick('https://music.apple.com/be/album/test/1');
    linkClick('https://too.fm/listen');
    linkClick('https://too.fm/presave', true);
    linkClick('https://open.spotify.com.example.org/track/test');
    expect(googleEvents().map(([, name]) => name)).toEqual([
      'page_view',
      'artist_view',
      'page_view',
      'release_view',
      'music_platform_click',
      'music_platform_click',
      'music_platform_click',
      'presave_click',
    ]);
    expect(
      googleEvents()
        .slice(-4)
        .map(([, , data]) => data.platform),
    ).toEqual(['spotify', 'apple_music', 'too_fm', 'too_fm']);
    expect(JSON.stringify(googleCommands())).not.toMatch(/private=|email=|#listen|\/track\/test/);
    expect(JSON.stringify(googleCommands())).not.toContain(artist.slug);
    expect(JSON.stringify(googleCommands())).not.toContain(release.slug);
    expect(metaEvents()).toEqual([]);
  });

  it('autorise Meta seul et capte uniquement des actions musicales explicites', async () => {
    await setup();
    consent.save({ statistics: false, marketing: true });
    await navigate(`/releases/${release.slug}?private=personal`);
    linkClick('https://too.fm/listen');
    linkClick('https://too.fm/presave?email=private', true);
    expect(metaEvents()).toEqual([
      'PageView',
      'ViewContent',
      'PageView',
      'ViewContent',
      'MusicPlatformClick',
      'PresaveClick',
    ]);
    expect(pixels.at(-1)?.searchParams.get('cd[interaction]')).toBe('link');
    expect(pixels.at(-1)?.searchParams.get('dl')).toBe(`${location.origin}/releases/:slug`);
    expect(pixels.map(String).join()).not.toMatch(/personal|email=|too\.fm/);
    expect(googleScript()).toBeNull();
  });

  it('arrête chaque fournisseur indépendamment et garde un choix après changement d’onglet', async () => {
    await setup();
    consent.save({ statistics: true, marketing: true });
    googleScript()?.dispatchEvent(new Event('load'));
    expect(metaEvents()).toEqual(['PageView', 'ViewContent']);
    expect(googleEvents()).toHaveLength(2);

    const stored = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY)!);
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ ...stored, statistics: false }));
    window.dispatchEvent(new StorageEvent('storage', { key: CONSENT_STORAGE_KEY }));
    await navigate(`/releases/${release.slug}`);
    expect(gaWindow[optOut]).toBe(true);
    expect(googleEvents()).toHaveLength(2);
    expect(metaEvents()).toEqual(['PageView', 'ViewContent', 'PageView', 'ViewContent']);

    consent.save({ statistics: false, marketing: false });
    await navigate('/confidentialite');
    linkClick('https://too.fm/listen');
    expect(googleEvents()).toHaveLength(2);
    expect(metaEvents()).toHaveLength(4);
  });

  it('ne configure pas la balise si le consentement est retiré pendant son chargement', async () => {
    await setup();
    consent.save({ statistics: true, marketing: false });
    consent.save({ statistics: false, marketing: false });
    googleScript()?.dispatchEvent(new Event('load'));
    expect(googleCommands()).toEqual([]);
    expect(gaWindow[optOut]).toBe(true);
  });

  it('sépare les lecteurs des catégories de mesure et restaure leur autorisation sur une autre route', async () => {
    vi.stubGlobal('IntersectionObserver', VisibleMediaObserver);
    await setup();
    await navigate(`/releases/${release.slug}`);
    const controls = app.querySelector('hss-release-platform-player')!;
    const spotify = controls.querySelector<HTMLButtonElement>('.platform button')!;
    expect(controls.querySelector('iframe')).toBeNull();
    expect(controls.querySelector('a[href^="https://open.spotify.com/"]')).not.toBeNull();

    consent.save({ statistics: true, marketing: false });
    fixture.detectChanges();
    expect(controls.querySelector('iframe')).toBeNull();
    googleScript()?.dispatchEvent(new Event('load'));
    consent.save({ statistics: false, marketing: true });
    fixture.detectChanges();
    expect(controls.querySelector('iframe')).toBeNull();

    consent.save({ statistics: false, marketing: false });
    const googleBefore = googleEvents().length;
    const metaBefore = metaEvents().length;
    spotify.click();
    fixture.detectChanges();
    expect(controls.querySelector('iframe')?.src).toContain('https://open.spotify.com/embed/');
    expect(googleEvents()).toHaveLength(googleBefore);
    expect(metaEvents()).toHaveLength(metaBefore);

    await navigate('/confidentialite');
    expect(app.querySelector('iframe')).toBeNull();
    await navigate(`/releases/${release.slug}`);
    expect(app.querySelector('iframe')?.src).toContain('https://open.spotify.com/embed/');
    consent.save({ statistics: false, marketing: false });
    fixture.detectChanges();
    expect(app.querySelector('iframe')).toBeNull();
    expect(googleEvents()).toHaveLength(googleBefore);
    expect(metaEvents()).toHaveLength(metaBefore);
  });

  it('restaure les choix valides et les désactive à expiration', async () => {
    const expiresAt = Date.now() + 60_000;
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        scope: `${ga4Id}:${metaId}`,
        statistics: false,
        marketing: true,
        media: ['youtube'],
        expiresAt,
      }),
    );
    await setup();
    expect(metaEvents()).toEqual(['PageView', 'ViewContent']);
    expect(consent.allowsMedia('youtube')).toBe(true);
    expect(app.querySelector('#privacy-preferences[open]')).toBeNull();
    vi.spyOn(Date, 'now').mockReturnValue(expiresAt);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(consent.choice()).toBeNull();
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
    await navigate(`/releases/${release.slug}`);
    expect(metaEvents()).toHaveLength(2);
    expect(app.querySelector('#privacy-preferences[open]')).not.toBeNull();
  });

  it('ignore les accords persistés si aucun identifiant n’est configuré', async () => {
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        scope: `${ga4Id}:${metaId}`,
        statistics: true,
        marketing: true,
        media: ['spotify'],
        expiresAt: Date.now() + 60_000,
      }),
    );
    await setup('', '');
    expect(consent.choice()).toBeNull();
    expect(app.querySelector('#privacy-preferences .privacy-summary')?.textContent).not.toContain(
      'Google Analytics 4',
    );
    expect(app.querySelector('#privacy-preferences[open]')).not.toBeNull();
    expect(googleScript()).toBeNull();
    expect(metaEvents()).toEqual([]);
  });

  it('redemande les choix après un ancien accord et gère les médias sans identifiants ni stockage', async () => {
    const legacyKey = 'hss-privacy-consent-v1';
    localStorage.setItem(
      legacyKey,
      JSON.stringify({
        scope: ':',
        statistics: true,
        marketing: true,
        expiresAt: Date.now() + 60_000,
      }),
    );
    try {
      vi.stubGlobal('IntersectionObserver', VisibleMediaObserver);
      await setup('', '');
      await navigate(`/releases/${release.slug}`);
      expect(app.querySelector('iframe')).toBeNull();
      expect(app.querySelector('#privacy-preferences[open]')).not.toBeNull();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Stockage indisponible');
      });
      app.querySelector<HTMLButtonElement>('#privacy-preferences .actions button')!.click();
      fixture.detectChanges();
      expect(consent.choice()).toMatchObject({
        statistics: false,
        marketing: false,
        media: ['spotify', 'appleMusic', 'youtube', 'tooFm', 'beatstars'],
      });
      expect(app.querySelectorAll('hss-release-platform-player iframe')).toHaveLength(2);
      expect(googleScript()).toBeNull();
      expect(metaEvents()).toEqual([]);
    } finally {
      localStorage.removeItem(legacyKey);
    }
  });

  it('ignore un enregistrement de médias mal formé', async () => {
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        scope: ':',
        statistics: false,
        marketing: false,
        media: ['spotify', 'unknown'],
        expiresAt: Date.now() + 60_000,
      }),
    );
    await setup('', '');
    expect(consent.choice()).toBeNull();
    expect(app.querySelector('#privacy-preferences[open]')).not.toBeNull();
    expect(app.querySelector('iframe')).toBeNull();
  });
});
