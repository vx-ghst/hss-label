import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import type { PageKey } from '../app.routes';
import { ANALYTICS_SETTINGS } from './analytics-settings';
import { findPublishedArtistBySlug } from './artists';
import { GoogleAnalytics } from './google-analytics';
import { PrivacyConsent } from './privacy-consent.service';
import { findPublishedReleaseBySlug } from './releases';

const pagePaths: Record<PageKey, string> = {
  home: '/',
  artist: '/artistes/:slug',
  release: '/releases/:slug',
  asbl: '/asbl',
  beats: '/beats',
  legalNotice: '/mentions-legales',
  privacy: '/confidentialite',
  notFound: '/404',
};

type MusicDestination = 'spotify' | 'apple_music' | 'too_fm';

const destinations: ReadonlyMap<string, MusicDestination> = new Map([
  ['open.spotify.com', 'spotify'],
  ['spotify.link', 'spotify'],
  ['music.apple.com', 'apple_music'],
  ['embed.music.apple.com', 'apple_music'],
  ['too.fm', 'too_fm'],
  ['www.too.fm', 'too_fm'],
]);

@Injectable({ providedIn: 'root' })
export class MusicAnalytics {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
    ? this.document.defaultView
    : null;
  private readonly router = inject(Router);
  private readonly consent = inject(PrivacyConsent);
  private readonly settings = inject(ANALYTICS_SETTINGS);
  private readonly navigation = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    takeUntilDestroyed(),
  );
  private readonly consentChanges = this.consent.changes.pipe(takeUntilDestroyed());
  private google?: GoogleAnalytics;
  private page?: { type: PageKey; slug?: string };
  private pageSequence = 0;
  private lastGoogleView = 0;
  private lastMetaView = 0;

  constructor() {
    const browser = this.browser;
    if (!browser || (!this.settings.ga4Id && !this.settings.metaId)) return;

    afterNextRender(() => {
      if (this.settings.ga4Id) {
        this.google = new GoogleAnalytics(this.document, browser, this.settings.ga4Id, () =>
          this.trackPage(),
        );
      }
      this.navigation.subscribe(() => this.updatePage());
      this.updatePage();
      this.consentChanges.subscribe((choice) => {
        this.google?.setEnabled(Boolean(choice?.statistics));
        this.trackPage();
      });
    });
  }

  outboundClick(event: MouseEvent): void {
    this.consent.expire();
    const choice = this.consent.choice();
    if (
      (!choice?.statistics && !choice?.marketing) ||
      event.defaultPrevented ||
      (event.type === 'auxclick' && event.button !== 1) ||
      !(event.target instanceof Element)
    )
      return;

    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || !['https:', 'http:'].includes(link.protocol)) return;
    const platform = destinations.get(link.hostname);
    if (!platform) return;
    if (platform === 'too_fm' && link.hasAttribute('data-presave')) this.presaveClick('link');
    else this.trackClick('music_platform_click', 'MusicPlatformClick', { platform });
  }

  presaveClick(interaction: 'link' | 'embed'): void {
    this.trackClick('presave_click', 'PresaveClick', {
      platform: 'too_fm',
      interaction,
      content_type: 'release',
    });
  }

  private trackClick(
    googleName: string,
    metaName: string,
    parameters: Record<string, string>,
  ): void {
    this.consent.expire();
    const choice = this.consent.choice();
    if (!this.page || !choice) return;
    if (this.page.slug) parameters = { content_type: this.page.type, ...parameters };
    if (choice.statistics) this.google?.event(googleName, parameters);
    if (choice.marketing) this.metaEvent(metaName, parameters);
  }

  private updatePage(): void {
    if (!this.router.lastSuccessfulNavigation()) return;
    const route = this.router.routerState.snapshot.root.firstChild;
    let type = (route?.data['page'] as PageKey | undefined) ?? 'notFound';
    const slug = route?.paramMap.get('slug') ?? '';
    let publishedSlug: string | undefined;
    if (type === 'artist' || type === 'release') {
      const item =
        type === 'artist' ? findPublishedArtistBySlug(slug) : findPublishedReleaseBySlug(slug);
      if (item) publishedSlug = item.slug;
      else type = 'notFound';
    }
    if (type === this.page?.type && publishedSlug === this.page.slug) return;
    this.page = { type, slug: publishedSlug };
    this.pageSequence++;
    this.trackPage();
  }

  private trackPage(): void {
    this.consent.expire();
    const page = this.page;
    const browser = this.browser;
    const choice = this.consent.choice();
    if (!page || !browser || !choice) return;
    const viewParameters = page.slug ? { content_type: page.type } : undefined;

    if (
      choice.statistics &&
      this.lastGoogleView !== this.pageSequence &&
      this.google?.setPage({
        page_location: `${browser.location.origin}${pagePaths[page.type]}`,
        page_referrer: `${browser.location.origin}/`,
        page_title: page.type,
      })
    ) {
      this.lastGoogleView = this.pageSequence;
      this.google.event('page_view');
      if (viewParameters) this.google.event(`${page.type}_view`, viewParameters);
    }
    if (choice.marketing && this.lastMetaView !== this.pageSequence) {
      this.lastMetaView = this.pageSequence;
      this.metaEvent('PageView');
      if (viewParameters) this.metaEvent('ViewContent', viewParameters);
    }
  }

  private metaEvent(name: string, parameters: Record<string, string> = {}): void {
    if (!this.settings.metaId || !this.page || !this.browser) return;
    // Use Meta's image pixel to control payloads and avoid automatic events or first-party Meta cookies.
    const query = new URLSearchParams({
      id: this.settings.metaId,
      ev: name,
      dl: `${this.browser.location.origin}${pagePaths[this.page.type]}`,
      ts: String(Date.now()),
    });
    for (const [key, value] of Object.entries(parameters)) query.set(`cd[${key}]`, value);
    const pixel = this.document.createElement('img');
    pixel.referrerPolicy = 'no-referrer';
    pixel.src = `https://www.facebook.com/tr?${query}`;
  }
}
