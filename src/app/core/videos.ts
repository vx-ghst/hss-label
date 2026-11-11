import { fallbackVideos } from './content';
import { cmsPublishedVideos, cmsVideoFilesExist } from './generated/cms-videos.generated';
import type { Video } from './video.model';

export interface VideoCollections {
  readonly publishedVideos: readonly Video[];
  readonly featuredVideos: readonly Video[];
  readonly usesCmsContent: boolean;
}

export function resolveVideoCollections(
  cmsVideos: readonly Video[],
  cmsFilesExist: boolean,
  fallback: readonly Video[],
): VideoCollections {
  const source = cmsFilesExist ? cmsVideos : fallback;
  const publishedVideos = source
    .filter((video) => video.status === 'published')
    .sort(
      (first, second) =>
        first.sortOrder - second.sortOrder ||
        second.date.localeCompare(first.date) ||
        first.title.localeCompare(second.title, 'fr'),
    );

  return {
    publishedVideos,
    featuredVideos: publishedVideos.filter((video) => video.featured),
    usesCmsContent: cmsFilesExist,
  };
}

const videoCollections = resolveVideoCollections(
  cmsPublishedVideos,
  cmsVideoFilesExist,
  fallbackVideos,
);

export const publishedVideos = videoCollections.publishedVideos;
export const featuredVideos = videoCollections.featuredVideos;
export const usesCmsVideoContent = videoCollections.usesCmsContent;

export function videosForArtist(
  artistId: string,
  source: readonly Video[] = publishedVideos,
): readonly Video[] {
  return source.filter((video) => video.artistIds.includes(artistId));
}
