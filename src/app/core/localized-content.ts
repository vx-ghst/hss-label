import type { Artist } from './artist.model';
import type { SiteLocale } from './site-settings';
import type { Video } from './video.model';

export function localizeText(french: string, translation: string | undefined, locale: SiteLocale) {
  return translation?.trim()
    ? { text: translation, lang: locale }
    : ({ text: french, lang: 'fr' } as const);
}

export function localizeList<T>(
  french: readonly T[],
  translation: readonly T[] | undefined,
  locale: SiteLocale,
) {
  return translation?.length
    ? { items: translation, lang: locale }
    : ({ items: french, lang: 'fr' } as const);
}

export function localizeArtist(artist: Artist, locale: SiteLocale) {
  const translation = artist.translations[locale];
  return {
    ...artist,
    shortBio: localizeText(artist.shortBio, translation?.shortBio, locale),
    biography: localizeText(artist.biography, translation?.biography, locale),
  };
}

export function localizeArtistGallery(artist: Pick<Artist, 'gallery'>, locale: SiteLocale) {
  return (artist.gallery ?? []).map(({ image, alt, caption, translations }) => ({
    image,
    alt: localizeText(alt, translations[locale]?.alt, locale),
    caption: localizeText(caption, translations[locale]?.caption, locale),
  }));
}

export type LocalizedArtistPhoto = ReturnType<typeof localizeArtistGallery>[number];

export function localizeVideo(video: Video, locale: SiteLocale) {
  return {
    ...video,
    description: localizeText(video.description, video.translations[locale]?.description, locale),
  };
}

const englishDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatDateOnly(value: string, locale: SiteLocale): string {
  if (locale === 'en') return englishDate.format(new Date(value));
  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}
