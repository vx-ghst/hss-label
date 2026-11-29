import { computed, inject, Injectable } from '@angular/core';
import { featuredArtists } from './artists';
import { SectionDefinition, SectionId, sections } from './content';
import { LanguageService } from './language.service';
import { showsReady } from './publication';
import { featuredReleases } from './releases';
import {
  beatStarsShop,
  localizeSiteSettings,
  MerchSettings,
  SectionSettingsMap,
  siteSettings,
} from './site-settings';
import { ShowsService } from './shows';
import { featuredVideos } from './videos';

export type SectionAvailability = Readonly<Record<SectionId, boolean>>;

export type VisibleSection = SectionDefinition & {
  readonly menuLabel: string;
  readonly navigationLabel: string;
};

export interface MerchMenuItem {
  readonly label: string;
  readonly url: string;
}

export function resolveVisibleSections(
  catalog: readonly SectionDefinition[],
  settings: SectionSettingsMap,
  availability: SectionAvailability,
): VisibleSection[] {
  return catalog.flatMap((section) => {
    const sectionSettings = settings[section.id];
    const visible =
      section.id === 'home' ||
      (sectionSettings.enabled && (!sectionSettings.hideWhenEmpty || availability[section.id]));

    return visible
      ? [
          {
            ...section,
            menuLabel: sectionSettings.menuLabel,
            navigationLabel: sectionSettings.navigationLabel ?? sectionSettings.menuLabel,
          },
        ]
      : [];
  });
}

export function resolveMenuSections(
  visibleSections: readonly VisibleSection[],
  settings: SectionSettingsMap,
): VisibleSection[] {
  return visibleSections.filter(
    (section) => section.id !== 'home' && settings[section.id].showInMenu,
  );
}

export function resolveMerchMenuItem(
  settings: MerchSettings = siteSettings.merch,
): MerchMenuItem | undefined {
  const { enabled, label, shopifyUrl } = settings;
  if (!enabled || !isValidShopifyUrl(shopifyUrl)) return undefined;
  return { label, url: shopifyUrl };
}

export function isValidShopifyUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password
    );
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class SectionVisibilityService {
  private readonly upcomingShows = inject(ShowsService).upcomingShows;
  private readonly language = inject(LanguageService).language;

  readonly settings = computed(() => localizeSiteSettings(siteSettings, this.language()));

  readonly visibleSections = computed(() =>
    resolveVisibleSections(publicSections, this.settings().sections, {
      home: true,
      releases: featuredReleases.length > 0,
      videos: featuredVideos.length > 0,
      artists: featuredArtists.length > 0,
      shows: this.upcomingShows().length > 0,
      beats: Boolean(beatStarsShop.player),
    }),
  );

  readonly menuSections = computed(() =>
    resolveMenuSections(this.visibleSections(), this.settings().sections),
  );
}

const publicSections = sections.filter(({ id }) => id !== 'shows' || showsReady);
