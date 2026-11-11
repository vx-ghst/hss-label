import type { Video } from './video.model';
import { resolveVideoCollections, videosForArtist } from './videos';

const fallback = [video({ id: 'fallback', slug: 'fallback', title: 'Fallback' })];

describe('collections de vidéos', () => {
  it('utilise le fallback uniquement lorsqu’aucun fichier CMS n’existe', () => {
    const result = resolveVideoCollections([], false, fallback);

    expect(result.usesCmsContent).toBe(false);
    expect(result.publishedVideos.map(({ id }) => id)).toEqual(['fallback']);
  });

  it('considère le CMS comme source de vérité même sans vidéo publiée', () => {
    const result = resolveVideoCollections(
      [video({ id: 'draft', slug: 'draft', status: 'draft' })],
      true,
      fallback,
    );

    expect(result.usesCmsContent).toBe(true);
    expect(result.publishedVideos).toEqual([]);
    expect(result.featuredVideos).toEqual([]);
  });

  it('filtre les brouillons, trie les vidéos et conserve uniquement les mises en avant', () => {
    const result = resolveVideoCollections(
      [
        video({ id: 'later', slug: 'later', title: 'Plus tard', sortOrder: 20 }),
        video({ id: 'not-featured', slug: 'not-featured', featured: false, sortOrder: 5 }),
        video({ id: 'first', slug: 'first', title: 'Première', sortOrder: 10 }),
        video({ id: 'draft', slug: 'draft', status: 'draft', sortOrder: 0 }),
      ],
      true,
      fallback,
    );

    expect(result.publishedVideos.map(({ id }) => id)).toEqual(['not-featured', 'first', 'later']);
    expect(result.featuredVideos.map(({ id }) => id)).toEqual(['first', 'later']);
  });

  it('conserve toutes les relations artistes d’une vidéo', () => {
    const result = resolveVideoCollections(
      [video({ artistIds: ['artist-one', 'artist-two'] })],
      true,
      fallback,
    );

    expect(result.publishedVideos[0].artistIds).toEqual(['artist-one', 'artist-two']);
  });

  it('retrouve toutes les vidéos associées à chaque artiste', () => {
    const source = [
      video({ id: 'summer', artistIds: ['hakim-le-medecin-legiste'] }),
      video({
        id: 'dark-night',
        artistIds: ['hakim-le-medecin-legiste', 'dr-reikai'],
      }),
    ];

    expect(videosForArtist('hakim-le-medecin-legiste', source).map(({ id }) => id)).toEqual([
      'summer',
      'dark-night',
    ]);
    expect(videosForArtist('dr-reikai', source).map(({ id }) => id)).toEqual(['dark-night']);
    expect(videosForArtist('baryton-makila', source)).toEqual([]);
  });
});

function video(overrides: Partial<Video> = {}): Video {
  return {
    id: 'video-id',
    slug: 'video-test',
    status: 'published',
    title: 'Vidéo test',
    description: '',
    youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail: '/media/test.webp',
    date: '2026-11-01',
    artistIds: ['artist-one'],
    featured: true,
    sortOrder: 10,
    translations: { fr: { description: '' } },
    ...overrides,
  };
}
