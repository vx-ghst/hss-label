import type { Artist } from './artist.model';
import { siteSettings } from './site-settings';
import type { Video } from './video.model';

export const site = {
  name: siteSettings.site.name,
  shortName: siteSettings.site.shortName,
  city: siteSettings.site.city,
  logo: siteSettings.site.logo,
  socialLinks: siteSettings.site.socialLinks,
  beatStarsUrl: siteSettings.beatStars.url,
  beatStarsPlayerId: siteSettings.beatStars.playerId,
};

export const sections = [
  { id: 'home', label: 'Home' },
  { id: 'releases', label: 'Releases' },
  { id: 'videos', label: 'Videos' },
  { id: 'artists', label: 'Artists' },
  { id: 'shows', label: 'Events' },
  { id: 'beats', label: 'BeatStars' },
] as const;

export type SectionId = (typeof sections)[number]['id'];
export type SectionDefinition = (typeof sections)[number];

export const fallbackArtists: readonly Artist[] = [
  {
    id: 'atlas-gris',
    slug: 'atlas-gris',
    status: 'published',
    name: 'Atlas Gris',
    image: '/media/atlas.webp',
    shortBio: 'Des couplets bruts sur des boucles découpées à la main.',
    biography:
      'Atlas Gris construit ses morceaux autour de samples courts, de silences et de récits de quartier. Sur scène, il retravaille ses textes au fil des instrumentales.',
    links: [],
    featured: true,
    sortOrder: 10,
    translations: {
      fr: {
        shortBio: 'Des couplets bruts sur des boucles découpées à la main.',
        biography:
          'Atlas Gris construit ses morceaux autour de samples courts, de silences et de récits de quartier. Sur scène, il retravaille ses textes au fil des instrumentales.',
      },
    },
  },
  {
    id: 'ligne-basse',
    slug: 'ligne-basse',
    status: 'published',
    name: 'Ligne Basse',
    image: '/media/ligne.webp',
    shortBio: 'Des basses épaisses, du grain et une obsession pour les breaks.',
    biography:
      'Ligne Basse assemble des rythmes à partir de vinyles, de boîtes à rythmes et de prises de terrain. Ses productions font le lien entre le beatmaking et les musiques électroniques.',
    links: [],
    featured: true,
    sortOrder: 20,
    translations: {
      fr: {
        shortBio: 'Des basses épaisses, du grain et une obsession pour les breaks.',
        biography:
          'Ligne Basse assemble des rythmes à partir de vinyles, de boîtes à rythmes et de prises de terrain. Ses productions font le lien entre le beatmaking et les musiques électroniques.',
      },
    },
  },
  {
    id: 'nuit-civile',
    slug: 'nuit-civile',
    status: 'published',
    name: 'Nuit Civile',
    image: '/media/nuit.webp',
    shortBio: 'Un rap nocturne aux images précises et aux refrains discrets.',
    biography:
      'Nuit Civile écrit à partir de conversations et de scènes ordinaires. Les arrangements laissent de la place à la voix, avec des basses sourdes et des textures de bande.',
    links: [],
    featured: true,
    sortOrder: 30,
    translations: {
      fr: {
        shortBio: 'Un rap nocturne aux images précises et aux refrains discrets.',
        biography:
          'Nuit Civile écrit à partir de conversations et de scènes ordinaires. Les arrangements laissent de la place à la voix, avec des basses sourdes et des textures de bande.',
      },
    },
  },
];

export const fallbackVideos: readonly Video[] = [
  {
    id: 'coupe-franche-session-live',
    slug: 'coupe-franche-session-live',
    status: 'published',
    title: 'Coupe franche — session live',
    description: '',
    thumbnail: '/media/atlas.webp',
    date: '2026-10-09',
    artistIds: ['atlas-gris'],
    featured: true,
    sortOrder: 10,
    translations: { fr: { description: '' } },
  },
  {
    id: 'salle-vide-en-studio',
    slug: 'salle-vide-en-studio',
    status: 'published',
    title: 'Salle vide — en studio',
    description: '',
    thumbnail: '/media/ligne.webp',
    date: '2026-09-18',
    artistIds: ['ligne-basse'],
    featured: true,
    sortOrder: 20,
    translations: { fr: { description: '' } },
  },
];

export const beats = [
  { title: 'Terrain vague', bpm: 87, style: 'Boom bap' },
  { title: 'Plein cadre', bpm: 92, style: 'Boom bap' },
  { title: 'Bande noire', bpm: 80, style: 'Hip-hop instrumental' },
];
