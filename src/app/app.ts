import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Location, ViewportScroller } from '@angular/common';
import { Title } from '@angular/platform-browser';
import {
  IsActiveMatchOptions,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import type { PageKey } from './app.routes';
import { findPublishedArtistBySlug } from './core/artists';
import { site } from './core/content';
import { LanguageService } from './core/language.service';
import { MusicAnalytics } from './core/music-analytics.service';
import { beatsReady } from './core/publication';
import { findPublishedReleaseBySlug } from './core/releases';
import { resolveMerchMenuItem, SectionVisibilityService } from './core/section-visibility';
import { OPEN_PRIVACY_PREFERENCES, PrivacyPreferences } from './shared/privacy-preferences';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, PrivacyPreferences],
  providers: [
    {
      provide: OPEN_PRIVACY_PREFERENCES,
      useFactory: () => inject(App).openPrivacyPreferences,
    },
  ],
  host: {
    '(document:click)': 'dismissMenuOnOutsideClick($event)',
    '(click)': 'analytics.outboundClick($event)',
    '(auxclick)': 'analytics.outboundClick($event)',
  },
  templateUrl: './app.html',
  styleUrls: ['./app.scss', './app-footer.scss'],
})
export class App {
  private readonly sectionVisibility = inject(SectionVisibilityService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly pageTitle = inject(Title);
  protected readonly languages = inject(LanguageService);
  protected readonly analytics = inject(MusicAnalytics);
  protected readonly copy = this.languages.copy;
  protected readonly skipHref = computed(() => {
    const currentUrl = this.router.lastSuccessfulNavigation()?.finalUrl;
    const path = currentUrl ? this.router.serializeUrl(currentUrl).split('#', 1)[0] : '/';
    return this.location.prepareExternalUrl(`${path}#main-content`);
  });
  protected readonly site = site;
  protected readonly sections = this.sectionVisibility.menuSections;
  protected readonly footerSections = computed(() =>
    this.sectionVisibility
      .visibleSections()
      .filter(({ id }) => id === 'releases' || id === 'artists' || id === 'videos'),
  );
  protected readonly footerCity = computed(() => this.sectionVisibility.settings().site.city);
  protected readonly secondaryMenu = computed(() => {
    const menu = this.sectionVisibility.settings().secondaryMenu;
    return { ...menu, beats: { ...menu.beats, enabled: beatsReady && menu.beats.enabled } };
  });
  protected readonly merch = computed(() =>
    resolveMerchMenuItem(this.sectionVisibility.settings().merch),
  );
  protected readonly menuOpen = signal(false);
  protected readonly sectionLinkMatch: IsActiveMatchOptions = {
    paths: 'exact',
    fragment: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
  };
  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  private readonly privacyPreferences = viewChild.required(PrivacyPreferences);
  protected readonly openPrivacyPreferences = () => this.privacyPreferences().openPreferences();
  private readonly menuToggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');
  private readonly viewport = inject(ViewportScroller);
  private readonly document = inject(DOCUMENT);
  private readonly destroy = inject(DestroyRef);

  constructor() {
    effect(() => {
      const copy = this.copy();
      if (!this.router.lastSuccessfulNavigation()) return;

      const route = this.router.routerState.snapshot.root.firstChild;
      const page = route?.data['page'] as PageKey | undefined;
      if (page === 'artist') {
        const artist = findPublishedArtistBySlug(route?.paramMap.get('slug') ?? '');
        this.pageTitle.setTitle(artist?.name ?? copy.artistNotFound);
      } else if (page === 'release') {
        const release = findPublishedReleaseBySlug(route?.paramMap.get('slug') ?? '');
        this.pageTitle.setTitle(`${release?.title ?? copy.releaseNotFound} · HSS`);
      } else {
        this.pageTitle.setTitle(!page || page === 'home' ? site.name : `${copy[page]} · HSS`);
      }
    });

    effect(() => {
      if (this.router.lastSuccessfulNavigation()) this.menuOpen.set(false);
    });

    afterNextRender(() => {
      const header = this.header().nativeElement;
      const rootStyle = this.document.documentElement.style;
      const syncHeaderHeight = () => {
        rootStyle.setProperty('--header-height', `${header.offsetHeight}px`);
      };
      syncHeaderHeight();
      this.viewport.setOffset(() => [0, header.offsetHeight]);

      const observer =
        typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(syncHeaderHeight);
      observer?.observe(header);
      this.destroy.onDestroy(() => {
        observer?.disconnect();
        rootStyle.removeProperty('--header-height');
      });
    });
  }

  protected skipToMain(event: MouseEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    this.viewport.scrollToAnchor('main-content', { behavior: 'instant' });
  }

  protected dismissMenu(event: Event): void {
    if (!this.menuOpen()) return;
    event.preventDefault();
    this.menuOpen.set(false);
    this.menuToggle().nativeElement.focus({ preventScroll: true });
  }

  protected dismissMenuOnOutsideClick(event: Event): void {
    if (this.menuOpen() && !event.composedPath().includes(this.header().nativeElement)) {
      this.menuOpen.set(false);
    }
  }
}
