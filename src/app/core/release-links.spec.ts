import {
  isLocalReleaseMedia,
  parseAppleMusicLink,
  parseSpotifyLink,
  parseTooFmUrl,
} from './release-links.mjs';

const spotifyId = '4zKj7Q8J3R9lj8MqWmSqCa';

it('construit uniquement des lecteurs Spotify et Apple Music à partir de chemins autorisés', () => {
  expect(parseSpotifyLink(`https://open.spotify.com/album/${spotifyId}`)?.height).toBe(352);
  expect(parseSpotifyLink(`https://open.spotify.com/album/${spotifyId}`, true)?.height).toBe(152);
  expect(
    parseSpotifyLink(`https://open.spotify.com/intl-fr/track/${spotifyId}?si=tracking`),
  ).toEqual({
    href: `https://open.spotify.com/track/${spotifyId}`,
    embed: `https://open.spotify.com/embed/track/${spotifyId}?theme=0`,
    height: 152,
  });
  expect(
    parseAppleMusicLink('https://music.apple.com/be/album/mon-single/123456?i=654321&tracking=1'),
  ).toEqual({
    href: 'https://music.apple.com/be/album/mon-single/123456?i=654321',
    embed: 'https://embed.music.apple.com/be/album/mon-single/123456?i=654321',
    height: 175,
  });
  for (const value of [
    `https://open.spotify.com.example.org/album/${spotifyId}`,
    `https://user@open.spotify.com/album/${spotifyId}`,
    `https://open.spotify.com:401/album/${spotifyId}`,
    `https://open.spotify.com/playlist/${spotifyId}`,
    `http://open.spotify.com/album/${spotifyId}`,
    'javascript:alert(1)',
  ])
    expect(parseSpotifyLink(value)).toBeUndefined();
  for (const value of [
    'https://music.apple.com.example.org/be/album/release/123456',
    'https://music.apple.com/be/album/release/123456?i=123&i=456',
    'https://music.apple.com/be/album/release%2fother/123456',
    'https://music.apple.com/be/artist/123456',
  ])
    expect(parseAppleMusicLink(value)).toBeUndefined();
});

it('limite les liens Too.fm et les chemins audio aux sources prises en charge', () => {
  expect(parseTooFmUrl('https://too.fm/xygnq1p')).toBe('https://too.fm/xygnq1p');
  expect(parseTooFmUrl('https://autre.example/xygnq1p')).toBeUndefined();
  expect(isLocalReleaseMedia('/media/uploads/extrait%20test.mp3')).toBe(true);
  expect(isLocalReleaseMedia('/media/%2e%2e/extrait.mp3')).toBe(false);
  expect(isLocalReleaseMedia('//example.org/extrait.mp3')).toBe(false);
});

it('conserve le lien officiel de l’album et utilise sa piste compacte configurée', () => {
  const album = 'https://music.apple.com/be/album/freestyle-1-single/6829084269';
  const tracks = [{ albumId: '6829084269', trackId: '6829084277' }];
  expect(parseAppleMusicLink(album, tracks)).toEqual({
    href: album,
    embed: 'https://embed.music.apple.com/be/album/freestyle-1-single/6829084269?i=6829084277',
    height: 175,
  });
  expect(parseAppleMusicLink(album + '?i=123', tracks)?.embed).toContain('?i=123');
  expect(parseAppleMusicLink(album, [{ ...tracks[0], trackId: 'invalid' }])?.height).toBe(450);
  expect(parseAppleMusicLink(album, [{ ...tracks[0], albumId: '123' }])?.height).toBe(450);
  expect(
    parseAppleMusicLink(album, JSON.parse('[{"albumId":"6829084269","trackId":6829084277}]'))
      ?.height,
  ).toBe(450);
});
