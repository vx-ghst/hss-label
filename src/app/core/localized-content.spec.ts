import { fallbackArtists, fallbackVideos } from './content';
import { formatDateOnly, localizeArtist, localizeVideo } from './localized-content';

it('traduit les biographies disponibles et signale le repli FR sans modifier l’identité de l’artiste', () => {
  const artist = fallbackArtists[0];
  const translated = localizeArtist(
    {
      ...artist,
      translations: {
        ...artist.translations,
        en: { shortBio: 'Short English bio', biography: '' },
      },
    },
    'en',
  );

  expect(translated.shortBio).toEqual({ text: 'Short English bio', lang: 'en' });
  expect(translated.biography).toEqual({ text: artist.biography, lang: 'fr' });
  expect(translated).toMatchObject({ name: artist.name, slug: artist.slug, image: artist.image });
  expect(localizeArtist(artist, 'en').shortBio).toEqual({ text: artist.shortBio, lang: 'fr' });
  expect(
    localizeArtist(
      { ...artist, translations: { en: { shortBio: '', biography: 'English biography' } } },
      'en',
    ).biography,
  ).toEqual({ text: 'English biography', lang: 'en' });
});

it('traduit seulement la description des vidéos et localise les dates sans décalage de fuseau', () => {
  const video = {
    ...fallbackVideos[0],
    description: 'Description FR',
    translations: { en: { description: 'English description' } },
  };
  expect(localizeVideo(video, 'en')).toMatchObject({
    title: video.title,
    artistIds: video.artistIds,
    description: { text: 'English description', lang: 'en' },
  });
  expect(localizeVideo(video, 'fr').description).toEqual({ text: 'Description FR', lang: 'fr' });
  expect(formatDateOnly('2026-10-09', 'fr')).toBe('09.10.2026');
  expect(formatDateOnly('2026-10-09', 'en')).toBe('9 Oct 2026');
});
