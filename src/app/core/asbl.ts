import type { Artist } from './artist.model';
import { findPublishedArtistById } from './artists';
import type { AsblContent, AsblTeamMember } from './asbl.model';
import { cmsAsblContent } from './generated/cms-asbl.generated';
import { localizeList, localizeText } from './localized-content';
import type { SiteLocale } from './site-settings';

export const fallbackAsblContent: AsblContent = {
  title: 'L’ASBL',
  eyebrow: 'HighSchool Surgery · Liège',
  introduction:
    'Un espace pour écrire, produire et apprendre à enregistrer, du premier texte à la première sortie.',
  image: '',
  presentation: '',
  missions: '',
  activities: [
    {
      title: 'Cours et ateliers',
      description: 'Écriture rap, initiation au beatmaking et prise de voix en studio.',
      image: '',
    },
    {
      title: 'Coaching artistique',
      description:
        'Des séances autour de la composition, du travail en studio et de la préparation à la scène.',
      image: '',
    },
    {
      title: 'Contact',
      description:
        'Les coordonnées et les dates d’atelier seront ajoutées avec les contenus officiels.',
      image: '',
    },
  ],
  team: [],
  email: '',
  phone: '',
  externalLinks: [],
  translations: {},
};

export function resolveAsblContent(content: AsblContent | undefined): AsblContent {
  return content ?? fallbackAsblContent;
}

export function resolveAsblTeam(
  members: readonly AsblTeamMember[] = [],
  source?: readonly Artist[],
) {
  return members.flatMap((member) => {
    const artist = findPublishedArtistById(member.artistId, source);
    return artist?.status === 'published' ? [{ ...member, artist }] : [];
  });
}

export function localizeAsbl(content: AsblContent, locale: SiteLocale, source?: readonly Artist[]) {
  const translation = content.translations[locale];
  const teamTranslations = new Map(translation?.team?.map((member) => [member.artistId, member]));
  return {
    title: localizeText(content.title, translation?.title, locale),
    eyebrow: localizeText(content.eyebrow, translation?.eyebrow, locale),
    introduction: localizeText(content.introduction, translation?.introduction, locale),
    presentation: localizeText(content.presentation, translation?.presentation, locale),
    missions: localizeText(content.missions, translation?.missions, locale),
    activities: localizeList(content.activities, translation?.activities, locale),
    externalLinks: localizeList(content.externalLinks, translation?.externalLinks, locale),
    image: content.image,
    email: content.email,
    phone: content.phone,
    team: resolveAsblTeam(content.team, source).map((member) => {
      const translated = teamTranslations.get(member.artistId);
      return {
        ...member,
        role: localizeText(member.role, translated?.role, locale),
        description: localizeText(member.description, translated?.description, locale),
      };
    }),
  };
}

export const asblContent = resolveAsblContent(cmsAsblContent);
