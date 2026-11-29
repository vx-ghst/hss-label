import type { AsblContent } from './asbl.model';
import { fallbackAsblContent, localizeAsbl, resolveAsblContent, resolveAsblTeam } from './asbl';
import { fallbackArtists } from './content';

describe('contenu ASBL', () => {
  it('utilise le contenu provisoire uniquement sans fichier CMS', () => {
    expect(resolveAsblContent(undefined)).toBe(fallbackAsblContent);
    expect(fallbackAsblContent.team).toEqual([]);
    expect(fallbackAsblContent.email).toBe('');
    expect(fallbackAsblContent.phone).toBe('');
  });

  it('utilise le document CMS même sans activité', () => {
    const cmsContent: AsblContent = {
      title: 'Titre CMS',
      eyebrow: 'Surtitre',
      introduction: 'Introduction',
      image: '',
      presentation: '',
      missions: '',
      activities: [],
      email: '',
      phone: '',
      externalLinks: [],
      translations: {},
    };

    expect(resolveAsblContent(cmsContent)).toBe(cmsContent);
    expect(resolveAsblContent(cmsContent).activities).toEqual([]);
  });
});

describe('resolveAsblTeam', () => {
  const [first, second, draft] = fallbackArtists;
  const source = [first, second, { ...draft, status: 'draft' as const }];
  const member = (artistId: string) => ({
    artistId,
    role: 'Coaching rap',
    description: 'Description ASBL',
  });

  it('résout les artistes publiés par ID dans l’ordre ASBL et ignore les autres', () => {
    const members = [member(second.id), member(draft.id), member('absent'), member(first.id)];

    expect(resolveAsblTeam(members, source)).toEqual([
      { ...members[0], artist: second },
      { ...members[3], artist: first },
    ]);
  });

  it('retourne une liste vide sans équipe ou sans artiste publié correspondant', () => {
    expect(resolveAsblTeam()).toEqual([]);
    expect(resolveAsblTeam([member(draft.id), member('absent')], source)).toEqual([]);
  });
});

it('traduit les membres par ID et conserve les données communes et les replis ASBL', () => {
  const [first, second] = fallbackArtists;
  const team = [first, second].map(({ id }) => ({
    artistId: id,
    role: 'Rôle FR',
    description: 'Description FR',
  }));
  const source: AsblContent = {
    ...fallbackAsblContent,
    image: '/media/asbl.webp',
    email: 'contact@example.org',
    phone: '+32 4 000 00 00',
    team,
    translations: {
      en: {
        ...fallbackAsblContent,
        title: 'The nonprofit',
        activities: [],
        team: [
          { ...team[1], role: 'Second member', description: '' },
          { ...team[0], role: 'First member', description: 'English bio' },
        ],
      },
    },
  };

  const result = localizeAsbl(source, 'en', fallbackArtists);
  expect(result.title).toEqual({ text: 'The nonprofit', lang: 'en' });
  expect(result.activities).toEqual({ items: source.activities, lang: 'fr' });
  expect(result.team.map(({ artist, role }) => [artist, role.text])).toEqual([
    [first, 'First member'],
    [second, 'Second member'],
  ]);
  expect(result.team[1].description).toEqual({ text: 'Description FR', lang: 'fr' });
  expect(result).toMatchObject({ image: source.image, email: source.email, phone: source.phone });
  expect(localizeAsbl(fallbackAsblContent, 'en').title.lang).toBe('fr');
});
