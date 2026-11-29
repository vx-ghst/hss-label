import type { AsblContent } from './asbl.model';
import { fallbackAsblContent, resolveAsblContent, resolveAsblTeam } from './asbl';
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
