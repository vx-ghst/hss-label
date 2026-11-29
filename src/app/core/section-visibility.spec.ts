import {
  SectionAvailability,
  isValidBeatStarsPlayerId,
  isValidBeatStarsUrl,
  resolveMenuSections,
  resolveBeatStarsUrl,
  resolveMerchMenuItem,
  resolveVisibleSections,
} from './section-visibility';
import { sections } from './content';
import {
  defaultSiteSettings,
  localizeSiteSettings,
  SectionSettingsMap,
  SiteSettings,
} from './site-settings';

const unavailable: SectionAvailability = {
  home: true,
  releases: false,
  videos: false,
  artists: false,
  shows: false,
  beats: false,
};

describe('visibilité des sections', () => {
  it('conserve toujours Home et masque les sections vides par défaut', () => {
    const settings: SectionSettingsMap = {
      ...defaultSiteSettings.sections,
      home: { ...defaultSiteSettings.sections.home, enabled: false },
    };

    const visible = resolveVisibleSections(sections, settings, unavailable);

    expect(visible.map(({ id }) => id)).toEqual(['home']);
  });

  it('respecte enabled, hideWhenEmpty et l’ordre stable du catalogue', () => {
    const availability: SectionAvailability = {
      home: true,
      releases: true,
      videos: false,
      artists: true,
      shows: true,
      beats: false,
    };
    const settings: SectionSettingsMap = {
      ...defaultSiteSettings.sections,
      artists: { ...defaultSiteSettings.sections.artists, enabled: false },
      videos: { ...defaultSiteSettings.sections.videos, hideWhenEmpty: false },
    };

    const visible = resolveVisibleSections(sections, settings, availability);

    expect(visible.map(({ id }) => id)).toEqual(['home', 'releases', 'videos', 'shows']);
  });

  it('ne place dans le menu que les sections visibles autorisées et utilise leur libellé', () => {
    const settings: SectionSettingsMap = {
      ...defaultSiteSettings.sections,
      releases: { ...defaultSiteSettings.sections.releases, menuLabel: 'Nouveautés' },
      artists: { ...defaultSiteSettings.sections.artists, showInMenu: false },
    };
    const availability: SectionAvailability = {
      home: true,
      releases: true,
      videos: false,
      artists: true,
      shows: false,
      beats: false,
    };

    const menu = resolveMenuSections(
      resolveVisibleSections(sections, settings, availability),
      settings,
    );

    expect(menu.map(({ id, menuLabel }) => [id, menuLabel])).toEqual([['releases', 'Nouveautés']]);
  });

  it('applique les réglages de la section Événements au DOM et au menu', () => {
    const resolve = (overrides: Partial<SectionSettingsMap['shows']>, upcoming: boolean) => {
      const settings = {
        ...defaultSiteSettings.sections,
        shows: { ...defaultSiteSettings.sections.shows, ...overrides },
      };
      const visible = resolveVisibleSections(sections, settings, {
        ...unavailable,
        shows: upcoming,
      });
      const menu = resolveMenuSections(visible, settings);
      return [visible.some(({ id }) => id === 'shows'), menu.some(({ id }) => id === 'shows')];
    };

    expect(resolve({}, true)).toEqual([true, true]);
    expect(resolve({}, false)).toEqual([false, false]);
    expect(resolve({ enabled: false }, true)).toEqual([false, false]);
    expect(resolve({ hideWhenEmpty: false }, false)).toEqual([true, true]);
    expect(resolve({ showInMenu: false }, true)).toEqual([true, false]);
  });

  it('traduit les libellés sans modifier la visibilité, les ancres ou les URL communes', () => {
    const settings: SiteSettings = {
      ...defaultSiteSettings,
      sections: {
        ...defaultSiteSettings.sections,
        videos: { ...defaultSiteSettings.sections.videos, hideWhenEmpty: false, showInMenu: false },
      },
      merch: { enabled: true, label: 'Boutique', shopifyUrl: 'https://example.myshopify.com' },
      beatStars: { url: 'https://beatstars.com/hss', playerId: 'hss' },
      translations: {
        en: {
          city: 'Liège, Belgium',
          sections: {
            ...defaultSiteSettings.sections,
            releases: { menuLabel: 'Releases', navigationLabel: 'Latest releases' },
            videos: { menuLabel: '', navigationLabel: '' },
          },
          secondaryMenu: { asbl: { label: 'Nonprofit' }, beats: { label: 'Beats' } },
          merch: { label: 'Merch' },
        },
      },
    };
    const fr = localizeSiteSettings(settings, 'fr');
    const en = localizeSiteSettings(settings, 'en');
    const availability = { ...unavailable, releases: true };
    const sectionsFr = resolveVisibleSections(sections, fr.sections, availability);
    const sectionsEn = resolveVisibleSections(sections, en.sections, availability);

    expect(sectionsEn.map(({ id }) => id)).toEqual(sectionsFr.map(({ id }) => id));
    expect(sectionsEn.find(({ id }) => id === 'videos')?.navigationLabel).toBe('Dernières vidéos');
    expect(
      resolveMenuSections(sectionsEn, en.sections).map(({ id, menuLabel }) => [id, menuLabel]),
    ).toEqual([['releases', 'Releases']]);
    expect(en.secondaryMenu.asbl).toEqual({
      enabled: fr.secondaryMenu.asbl.enabled,
      label: 'Nonprofit',
    });
    expect(en.beatStars).toBe(settings.beatStars);
    expect(resolveMerchMenuItem(en.merch)).toEqual({
      label: 'Merch',
      url: settings.merch.shopifyUrl,
    });
  });
});

describe('entrée Merch', () => {
  it('reste masquée si elle est désactivée ou si son URL Shopify est invalide', () => {
    expect(
      resolveMerchMenuItem({
        enabled: false,
        label: 'MERCH',
        shopifyUrl: 'https://hss.myshopify.com',
      }),
    ).toBeUndefined();
    expect(
      resolveMerchMenuItem({
        enabled: true,
        label: 'MERCH',
        shopifyUrl: 'http://hss.myshopify.com',
      }),
    ).toBeUndefined();
    expect(
      resolveMerchMenuItem({ enabled: true, label: 'MERCH', shopifyUrl: 'not-an-url' }),
    ).toBeUndefined();
  });

  it('accepte une boutique Shopify HTTPS activée', () => {
    expect(
      resolveMerchMenuItem({
        enabled: true,
        label: 'Boutique',
        shopifyUrl: 'https://hss-label.myshopify.com',
      }),
    ).toEqual({ label: 'Boutique', url: 'https://hss-label.myshopify.com' });
  });

  it('accepte un domaine personnalisé HTTPS pour une boutique Shopify', () => {
    expect(
      resolveMerchMenuItem({
        enabled: true,
        label: 'Shop',
        shopifyUrl: 'https://shop.hss-label.be',
      }),
    ).toEqual({ label: 'Shop', url: 'https://shop.hss-label.be' });
  });
});

describe('réglages BeatStars', () => {
  it('accepte uniquement une URL HTTPS BeatStars', () => {
    expect(isValidBeatStarsUrl('https://hss-label.beatstars.com')).toBe(true);
    expect(isValidBeatStarsUrl('https://beatstars.com/hss-label')).toBe(true);
    expect(isValidBeatStarsUrl('http://hss-label.beatstars.com')).toBe(false);
    expect(isValidBeatStarsUrl('https://example.com/beatstars')).toBe(false);
    expect(resolveBeatStarsUrl({ url: 'invalid', playerId: '' })).toBeUndefined();
  });

  it('valide le format de l’identifiant du lecteur', () => {
    expect(isValidBeatStarsPlayerId('hss_player-1')).toBe(true);
    expect(isValidBeatStarsPlayerId('')).toBe(false);
    expect(isValidBeatStarsPlayerId('player id')).toBe(false);
  });
});
