import { beatStarsPlayerUrl, parseBeatStarsProPage } from './beatstars-links.mjs';
import { cmsSiteSettings } from './generated/cms-site-settings.generated';
import { localizeText } from './localized-content';

export type SiteLocale = 'fr' | 'en';
export type SectionSettingId = 'home' | 'releases' | 'videos' | 'artists' | 'shows' | 'beats';

export interface SectionSettings {
  readonly enabled: boolean;
  readonly hideWhenEmpty: boolean;
  readonly showInMenu: boolean;
  readonly menuLabel: string;
  readonly navigationLabel: string;
}

export type SectionSettingsMap = {
  readonly [section in SectionSettingId]: SectionSettings;
};

export interface MenuLinkSettings {
  readonly enabled: boolean;
  readonly label: string;
}

export interface MerchSettings extends MenuLinkSettings {
  readonly shopifyUrl: string;
}

export interface BeatStarsSettings {
  readonly url: string;
  readonly storeId: string;
}

export interface SocialLinkSettings {
  readonly label: string;
  readonly url: string;
}

export interface SiteIdentitySettings {
  readonly name: string;
  readonly shortName: string;
  readonly city: string;
  readonly logo: string;
  readonly socialLinks: readonly SocialLinkSettings[];
}

export interface SiteSettingsTranslation {
  readonly city: string;
  readonly sections: Readonly<
    Record<SectionSettingId, Pick<SectionSettings, 'menuLabel' | 'navigationLabel'>>
  >;
  readonly secondaryMenu: {
    readonly asbl: Pick<MenuLinkSettings, 'label'>;
  };
  readonly merch: Pick<MerchSettings, 'label'>;
}

export interface SiteSettings {
  readonly site: SiteIdentitySettings;
  readonly sections: SectionSettingsMap;
  readonly secondaryMenu: {
    readonly asbl: MenuLinkSettings;
  };
  readonly merch: MerchSettings;
  readonly beatStars: BeatStarsSettings;
  readonly translations: Readonly<Partial<Record<SiteLocale, SiteSettingsTranslation>>>;
}

export const defaultSiteSettings: SiteSettings = {
  site: {
    name: 'HighSchool Surgery',
    shortName: 'HSS LABEL',
    city: 'Liège, Belgique',
    logo: '',
    socialLinks: [],
  },
  sections: {
    home: {
      enabled: true,
      hideWhenEmpty: false,
      showInMenu: false,
      menuLabel: 'Accueil',
      navigationLabel: 'Accueil',
    },
    releases: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Sorties',
      navigationLabel: 'Dernières sorties',
    },
    videos: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Vidéos',
      navigationLabel: 'Dernières vidéos',
    },
    artists: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Artistes',
      navigationLabel: 'Artistes',
    },
    shows: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Événements',
      navigationLabel: 'Événements à venir',
    },
    beats: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Beatstore',
      navigationLabel: 'Instrumentales',
    },
  },
  secondaryMenu: {
    asbl: { enabled: true, label: 'ASBL' },
  },
  merch: {
    enabled: false,
    label: 'Boutique',
    shopifyUrl: '',
  },
  beatStars: {
    url: '',
    storeId: '',
  },
  translations: {},
};

export const siteSettings: SiteSettings = cmsSiteSettings ?? defaultSiteSettings;

export function resolveBeatStarsShop({ url, storeId }: BeatStarsSettings) {
  const proPage = parseBeatStarsProPage(url);
  return { proPage, player: proPage ? beatStarsPlayerUrl(storeId) : undefined };
}

export const beatStarsShop = resolveBeatStarsShop(siteSettings.beatStars);

export function localizeSiteSettings(settings: SiteSettings, locale: SiteLocale): SiteSettings {
  const translation = settings.translations[locale];
  const label = (base: string, translated?: string) => localizeText(base, translated, locale).text;
  const sectionIds = Object.keys(settings.sections) as SectionSettingId[];
  const sections = Object.fromEntries(
    sectionIds.map((id) => {
      const section = settings.sections[id];
      return [
        id,
        {
          ...section,
          menuLabel: label(section.menuLabel, translation?.sections?.[id]?.menuLabel),
          navigationLabel: label(
            section.navigationLabel,
            translation?.sections?.[id]?.navigationLabel,
          ),
        },
      ];
    }),
  ) as SectionSettingsMap;

  return {
    ...settings,
    site: { ...settings.site, city: label(settings.site.city, translation?.city) },
    sections,
    secondaryMenu: {
      asbl: {
        ...settings.secondaryMenu.asbl,
        label: label(settings.secondaryMenu.asbl.label, translation?.secondaryMenu?.asbl?.label),
      },
    },
    merch: { ...settings.merch, label: label(settings.merch.label, translation?.merch?.label) },
  };
}
