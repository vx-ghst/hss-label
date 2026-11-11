import type { AsblContent } from './asbl.model';
import { fallbackAsblContent, resolveAsblContent } from './asbl';

describe('contenu ASBL', () => {
  it('utilise le contenu provisoire uniquement sans fichier CMS', () => {
    expect(resolveAsblContent(undefined)).toBe(fallbackAsblContent);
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
