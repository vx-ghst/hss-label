export type MusicPlatform = 'spotify' | 'appleMusic';

export interface MusicPlayerLink {
  readonly href: string;
  readonly embed: string;
  readonly height: number;
}

export function parseHttpsUrl(value: string): URL | undefined {
  if (!/^https:\/\//i.test(value) || /[\\\x00-\x20\x7f]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password && !url.port
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

export function parseTooFmUrl(value: string): string | undefined {
  const url = parseHttpsUrl(value);
  if (
    !url ||
    !['too.fm', 'www.too.fm'].includes(url.hostname) ||
    !/^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)
  ) {
    return undefined;
  }
  return url.href;
}

export function parseSpotifyLink(value: string, compact = false): MusicPlayerLink | undefined {
  const url = parseHttpsUrl(value);
  if (url?.hostname !== 'open.spotify.com') return undefined;
  const match =
    /^\/(?:embed\/|intl-[a-z]{2}(?:-[a-z]{2})?\/)?(track|album)\/([A-Za-z0-9]{22})\/?$/.exec(
      url.pathname,
    );
  if (!match) return undefined;
  const [, type, id] = match;
  return {
    href: `https://open.spotify.com/${type}/${id}`,
    embed: `https://open.spotify.com/embed/${type}/${id}?theme=0`,
    height: type === 'track' || compact ? 152 : 352,
  };
}

export function parseAppleMusicLink(
  value: string,
  compactTracks: readonly { albumId: string; trackId: string }[] = [],
): MusicPlayerLink | undefined {
  const url = parseHttpsUrl(value);
  if (!url || !['music.apple.com', 'embed.music.apple.com'].includes(url.hostname))
    return undefined;
  const path = url.pathname.replace(/\/$/, '');
  const match = /^\/[a-z]{2}\/(album|song)\/(?:(?:[a-z0-9-]|%[a-f0-9]{2})+\/)?(\d+)$/i.exec(path);
  if (!match || /%(?:2f|5c)/i.test(path)) return undefined;
  const [, type, itemId] = match;
  const trackIds = url.searchParams.getAll('i');
  const trackId = trackIds[0];
  if (trackIds.length && (trackIds.length !== 1 || type !== 'album' || !/^\d+$/.test(trackId))) {
    return undefined;
  }
  const trackQuery = trackId ? `?i=${trackId}` : '';
  const configuredTrack =
    type === 'album' && !trackId
      ? compactTracks.find(({ albumId }) => albumId === itemId)?.trackId
      : undefined;
  const embedQuery =
    typeof configuredTrack === 'string' && /^\d+$/.test(configuredTrack)
      ? `?i=${configuredTrack}`
      : trackQuery;
  return {
    href: `https://music.apple.com${path}${trackQuery}`,
    embed: `https://embed.music.apple.com${path}${embedQuery}`,
    height: type === 'song' || embedQuery ? 175 : 450,
  };
}

export function isLocalReleaseMedia(value: string): boolean {
  try {
    const decoded = decodeURIComponent(value);
    return (
      decoded.startsWith('/media/') &&
      decoded
        .slice(7)
        .split('/')
        .every(
          (part) => part && part !== '.' && part !== '..' && !/[\\?#%\x00-\x1f\x7f]/.test(part),
        ) &&
      !/%2f/i.test(value)
    );
  } catch {
    return false;
  }
}
