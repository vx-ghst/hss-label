export const mediaProviders = {
  spotify: {
    name: 'Spotify',
    privacy: 'https://www.spotify.com/be-fr/legal/privacy-policy/',
  },
  appleMusic: {
    name: 'Apple Music',
    privacy: 'https://www.apple.com/legal/privacy/data/fr/apple-music/',
    privacyEn: 'https://www.apple.com/legal/privacy/data/en/apple-music/',
  },
  youtube: {
    name: 'YouTube',
    privacy: 'https://policies.google.com/privacy?hl=fr',
    privacyEn: 'https://policies.google.com/privacy?hl=en',
  },
  tooFm: {
    name: 'Too.fm',
    privacy: 'https://toolost.com/privacy-policy',
  },
  beatstars: {
    name: 'BeatStars',
    privacy: 'https://www.beatstars.com/privacy-policy',
  },
} as const;

export type MediaProvider = keyof typeof mediaProviders;
export const mediaProviderKeys = Object.keys(mediaProviders) as MediaProvider[];

export function mediaPrivacyUrl(provider: MediaProvider, locale: 'fr' | 'en'): string {
  const details = mediaProviders[provider];
  return locale === 'en' && 'privacyEn' in details ? details.privacyEn : details.privacy;
}
