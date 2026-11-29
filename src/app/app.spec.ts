import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { asblContent, localizeAsbl } from './core/asbl';
import { publishedArtists } from './core/artists';
import { serverRoutes } from './app.routes.server';
import { cmsPublishedShows } from './core/generated/cms-shows.generated';
import { LANGUAGE_STORAGE_KEY } from './core/language.service';
import { featuredReleases, publishedReleases } from './core/releases';
import { getUpcomingShows, ShowsService } from './core/shows';
import { siteSettings } from './core/site-settings';

describe('HSS Label', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.documentElement.lang = 'fr';
  });

  it('rend le menu principal et les liens légaux', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const app: HTMLElement = fixture.nativeElement;
    expect(app.querySelector('header')?.textContent).toContain('HSS LABEL');
    expect(app.querySelector('#site-menu a[href="/#beats"]')?.textContent?.trim()).toBe(
      'Beatstore',
    );
    expect(app.querySelector('a[href="/beats"]')).toBeNull();
    expect(app.querySelector('header a[target="_blank"]')).toBeNull();
    expect(app.querySelectorAll('#privacy-preferences .provider-links a')).toHaveLength(5);
    expect(
      app.querySelector('#privacy-preferences a[href="https://www.beatstars.com/privacy-policy"]'),
    ).not.toBeNull();
    expect(app.querySelector('footer a[href="/#releases"]')).not.toBeNull();
    expect(app.querySelector('footer a[href="/beats"]')).toBeNull();
    expect(app.querySelector('a[href="/confidentialite"]')).not.toBeNull();
    expect(app.querySelector('footer')?.textContent).not.toContain('Prototype');
  });

  it('prérend une route pour chaque artiste publié', async () => {
    const artistRoute = serverRoutes.find((route) => route.path === 'artistes/:slug');
    if (!artistRoute || !('getPrerenderParams' in artistRoute))
      throw new Error('Route de prérendu absente');
    expect(await artistRoute?.getPrerenderParams?.()).toEqual(
      publishedArtists.map((artist) => ({ slug: artist.slug })),
    );
  });

  it('prérend les sorties publiées, même hors mise en avant', async () => {
    const route = serverRoutes.find(({ path }) => path === 'releases/:slug');
    if (!route || !('getPrerenderParams' in route)) throw new Error('Route Sorties absente');
    expect(await route.getPrerenderParams?.()).toEqual(
      publishedReleases.map(({ slug }) => ({ slug })),
    );
  });

  it('place le Beatstore avant Radio Prima et actualise la navigation à son expiration', async () => {
    let observePanel: (target: Element) => void;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          if (!options?.rootMargin) return;
          observePanel = (target) =>
            callback(
              [{ isIntersecting: true, target } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe() {}
        disconnect() {}
      },
    );
    const radio = cmsPublishedShows.find(({ id }) => id === 'radio-prima')!;
    const upcomingShows = signal(getUpcomingShows([radio], Date.parse(radio.startsAt) - 1));
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: ShowsService, useValue: { upcomingShows } },
      ],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    const app = fixture.nativeElement as HTMLElement;
    app.querySelector<HTMLButtonElement>('.menu-toggle')!.click();
    fixture.detectChanges();
    const order = ['home', 'releases', 'videos', 'artists', 'beats', 'shows'];
    const links = (selector: string) =>
      Array.from(app.querySelectorAll(selector), (link) => link.getAttribute('href'));
    expect(Array.from(app.querySelectorAll('hss-home > section'), ({ id }) => id)).toEqual(order);
    expect(links('.section-nav a')).toEqual(order.map((id) => `#${id}`));
    expect(links('#site-menu a[href^="/#"]')).toEqual(order.slice(1).map((id) => `/#${id}`));

    observePanel!(app.querySelector('#beats')!);
    fixture.detectChanges();
    expect(links('.section-arrows a')).toEqual(['#artists', '#shows']);
    observePanel!(app.querySelector('#shows')!);
    fixture.detectChanges();
    expect(links('.section-arrows a')).toEqual(['#beats']);

    const event = app.querySelector('#shows hss-show-card')!;
    expect(app.querySelector('#shows-title')?.textContent).toBe('Événements à venir');
    expect(app.querySelector('#site-menu a[href="/#shows"]')?.textContent?.trim()).toBe(
      'Événements',
    );
    expect(event.querySelector('h3')?.textContent).toBe('Passage Radio à Radio Prima');
    expect(event.querySelector('time')?.textContent).toContain('18:00 (UTC+01:00)');
    expect(event.textContent).toContain('Liège, Belgique');
    expect(event.textContent).toContain('Annoncé');
    expect(event.textContent).not.toContain('N/A');
    expect(Array.from(event.querySelectorAll('a'), (link) => link.getAttribute('href'))).toEqual([
      '/artistes/baryton-makila',
      '/artistes/dr-reikai',
      '/artistes/hakim-le-medecin-legiste',
    ]);

    app.querySelector<HTMLButtonElement>('.language-switch [lang="en"]')!.click();
    fixture.detectChanges();
    expect(app.querySelector('#shows-title')?.textContent).toBe('Upcoming events');
    expect(app.querySelector('#site-menu a[href="/#shows"]')?.textContent?.trim()).toBe('Events');
    expect(event.querySelector('h3')?.getAttribute('lang')).toBe('fr');
    expect(event.textContent).toContain('Announced');

    const beatstore = app.querySelector('#beats');
    expect(
      beatstore?.querySelector('a[href="https://highschoolsurgery.beatstars.com"]'),
    ).not.toBeNull();
    expect(beatstore?.querySelector('iframe')).toBeNull();
    expect(app.querySelector('#site-menu a[href="/#beats"]')?.textContent?.trim()).toBe(
      'Beatstore',
    );

    upcomingShows.set(getUpcomingShows([radio], Date.parse(radio.startsAt)));
    fixture.detectChanges();
    expect(app.querySelector('#shows')).toBeNull();
    expect(app.querySelector('#site-menu a[href="/#shows"]')).toBeNull();
    expect(app.querySelector('#beats')).toBe(beatstore);
    expect(app.querySelector('#site-menu a[href="/#beats"]')).not.toBeNull();
    expect(links('.section-nav a[aria-current]')).toEqual(['#beats']);
    expect(links('.section-arrows a')).toEqual(['#artists']);
  });

  it('déplace le focus vers le contenu courant sans navigation ni perte du fragment', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes, withComponentInputBinding())],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const app: HTMLElement = fixture.nativeElement;
    const link = app.querySelector<HTMLAnchorElement>('.skip')!;
    const main = app.querySelector<HTMLElement>('main')!;

    for (const path of [
      '/',
      '/artistes/hakim-le-medecin-legiste',
      '/artistes/dr-reikai?source=audit#artist-videos-title',
      '/artistes/baryton-makila',
      '/releases/freestyle-1',
      '/asbl',
      '/mentions-legales',
      '/confidentialite',
    ]) {
      expect(await router.navigateByUrl(path)).toBe(true);
      fixture.detectChanges();
      const navigation = router.lastSuccessfulNavigation();
      expect(link.getAttribute('href')).toBe(`${path.split('#', 1)[0]}#main-content`);
      link.focus();
      const activation = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(activation);
      expect(activation.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(main);
      expect(router.url).toBe(path);
      expect(router.lastSuccessfulNavigation()).toBe(navigation);
    }

    expect(scroll).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }));
  });

  it('met à jour le menu, les pages et les titres sans changer de route ni de fragment', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes, withComponentInputBinding())],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const app = fixture.nativeElement as HTMLElement;
    const select = (locale: string) => {
      app.querySelector<HTMLButtonElement>(`.language-switch [lang="${locale}"]`)!.click();
      fixture.detectChanges();
    };
    const navigate = async (url: string) => {
      await router.navigateByUrl(url);
      fixture.detectChanges();
    };

    await navigate('/#artists');
    const featured = featuredReleases.find(({ slug }) => slug === 'freestyle-1');
    const releaseLink = app.querySelector('#releases a[href="/releases/freestyle-1"]');
    expect(Boolean(releaseLink)).toBe(Boolean(featured && siteSettings.sections.releases.enabled));
    const section = app.querySelector('#artists');
    expect(section).not.toBeNull();
    expect(app.querySelector('#artists-title')?.textContent).toBe('Artistes');
    app.querySelector<HTMLButtonElement>('.menu-toggle')!.click();
    select('en');
    expect(router.url).toBe('/#artists');
    expect(app.querySelector('#artists')).toBe(section);
    expect(app.querySelector('#artists-title')?.textContent).toBe('Artists');
    expect(app.querySelector('.menu-toggle')?.getAttribute('aria-expanded')).toBe('true');
    expect(app.querySelector('.language-switch [lang="en"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(app.querySelector('#site-menu a[href="/#artists"]')?.textContent?.trim()).toBe(
      siteSettings.translations.en?.sections.artists.menuLabel ??
        siteSettings.sections.artists.menuLabel,
    );

    const menu = app.querySelector<HTMLButtonElement>('.menu-toggle')!;
    app
      .querySelector('#site-menu a')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menu);

    menu.click();
    app.querySelector<HTMLElement>('main')!.click();
    fixture.detectChanges();
    expect(menu.getAttribute('aria-expanded')).toBe('false');

    menu.click();
    if (featured) {
      await navigate('/releases/freestyle-1');
      expect(app.querySelector('main h1')?.textContent).toBe(featured.title);
      expect(document.title).toBe(`${featured.title} · HSS`);
      expect(app.querySelector('main iframe')).toBeNull();
    }
    await navigate('/asbl');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(app.querySelector('h1')?.textContent).toBe(localizeAsbl(asblContent, 'en').title.text);
    expect(document.title).toBe('Nonprofit Association · HSS');
    app.querySelector<HTMLAnchorElement>('footer a[href="/mentions-legales"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(app.querySelector('h1')?.textContent).toBe('Legal notice');
    expect(document.title).toBe('Legal notice · HSS');
    expect(app.querySelector('main h2')?.textContent).toBe('Site publisher');
    expect(app.querySelector('main')?.textContent).toContain('BE 1034.926.949');
    expect(app.querySelector('main time')?.getAttribute('datetime')).toBe('2026-11-29');
    app.querySelector<HTMLAnchorElement>('main a[href="/confidentialite"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(app.querySelector('main h2')?.textContent).toBe('Data controller');
    expect(app.querySelector('main a[href="mailto:highschoolsurgery@gmail.com"]')).not.toBeNull();
    const preferences = app.querySelector<HTMLDialogElement>('#privacy-preferences')!;
    const showModal = vi.fn();
    Object.defineProperty(preferences, 'showModal', { value: showModal });
    app
      .querySelector<HTMLButtonElement>('main button[aria-controls="privacy-preferences"]')!
      .click();
    expect(showModal).toHaveBeenCalledOnce();
    select('fr');
    expect(app.querySelector('main h2')?.textContent).toBe('Responsable du traitement');
    await navigate('/mentions-legales');
    select('fr');
    expect(router.url).toBe('/mentions-legales');
    expect(app.querySelector('h1')?.textContent).toBe('Mentions légales');
    expect(document.title).toBe('Mentions légales · HSS');
    await navigate('/beats');
    expect(router.url).toBe('/#beats');
    const beatstore = app.querySelector('#beats')!;
    expect(beatstore.querySelector('h2')?.textContent).toBe('Beatstore');
    expect(
      beatstore.querySelector('a[href="https://highschoolsurgery.beatstars.com"]'),
    ).not.toBeNull();
    expect(beatstore.querySelector('iframe')).toBeNull();
    expect(beatstore.textContent).not.toMatch(/Terrain vague|Plein cadre|Bande noire/);
    expect(app.querySelector('.beat-list')).toBeNull();
    await navigate('/absent');
    expect(app.querySelector('main a')?.getAttribute('href')).toBe('/#home');
    select('en');
    expect(document.title).toBe('Page not found · HSS');
    await navigate('/artistes/absent');
    expect(document.title).toBe('Artist not found');
  });
});
