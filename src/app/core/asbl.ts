import type { AsblContent } from './asbl.model';
import { cmsAsblContent } from './generated/cms-asbl.generated';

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
  email: '',
  phone: '',
  externalLinks: [],
  translations: {},
};

export function resolveAsblContent(content: AsblContent | undefined): AsblContent {
  return content ?? fallbackAsblContent;
}

export const asblContent = resolveAsblContent(cmsAsblContent);
