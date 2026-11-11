import { cmsSiteSettings } from './generated/cms-site-settings.generated';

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
  readonly playerId: string;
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
    readonly beats: Pick<MenuLinkSettings, 'label'>;
  };
  readonly merch: Pick<MerchSettings, 'label'>;
}

export interface SiteSettings {
  readonly site: SiteIdentitySettings;
  readonly sections: SectionSettingsMap;
  readonly secondaryMenu: {
    readonly asbl: MenuLinkSettings;
    readonly beats: MenuLinkSettings;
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
      menuLabel: 'Home',
      navigationLabel: 'Accueil',
    },
    releases: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Releases',
      navigationLabel: 'Dernières sorties',
    },
    videos: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Videos',
      navigationLabel: 'Dernières vidéos',
    },
    artists: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Artists',
      navigationLabel: 'Artistes',
    },
    shows: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'Shows',
      navigationLabel: 'Prochains concerts',
    },
    beats: {
      enabled: true,
      hideWhenEmpty: true,
      showInMenu: true,
      menuLabel: 'BeatStars',
      navigationLabel: 'Instrumentales BeatStars',
    },
  },
  secondaryMenu: {
    asbl: { enabled: true, label: 'ASBL' },
    beats: { enabled: false, label: 'Beats' },
  },
  merch: {
    enabled: false,
    label: 'MERCH',
    shopifyUrl: '',
  },
  beatStars: {
    url: '',
    playerId: '',
  },
  translations: {},
};

export const siteSettings: SiteSettings = cmsSiteSettings ?? defaultSiteSettings;
