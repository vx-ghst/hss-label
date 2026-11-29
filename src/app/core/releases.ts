import { findPublishedArtistById } from './artists';
import { cmsPublishedReleases } from './generated/cms-releases.generated';
import { localizeText } from './localized-content';
import type { Release } from './release.model';
import type { SiteLocale } from './site-settings';

export function resolveReleases(source: readonly Release[]) {
  const published = source
    .filter(({ status }) => status === 'published')
    .sort(
      (first, second) =>
        first.sortOrder - second.sortOrder ||
        second.date.localeCompare(first.date) ||
        first.slug.localeCompare(second.slug),
    );
  return { published, featured: published.filter(({ featured }) => featured) };
}

const collections = resolveReleases(cmsPublishedReleases);
export const publishedReleases = collections.published;
export const featuredReleases = collections.featured;

export function findPublishedReleaseBySlug(slug: string) {
  return publishedReleases.find((release) => release.slug === slug);
}

export function releasesForArtist(id: string, catalog: readonly Release[] = publishedReleases) {
  return catalog.filter(
    (release) => release.artistIds.includes(id) || release.featuredArtistIds.includes(id),
  );
}

export function releaseArtists(release: Release) {
  return [...new Set([...release.artistIds, ...release.featuredArtistIds])].flatMap((id) => {
    const artist = findPublishedArtistById(id);
    return artist ? [artist] : [];
  });
}

export function releaseDescription(release: Release, language: SiteLocale) {
  return localizeText(release.description, release.translations[language]?.description, language);
}
