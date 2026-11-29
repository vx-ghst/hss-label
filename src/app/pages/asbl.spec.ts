import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { AsblTeamMember } from '../core/asbl.model';
import { fallbackAsblContent, resolveAsblTeam } from '../core/asbl';
import { fallbackArtists } from '../core/content';
import { AsblPage, contentPhoneHref } from './asbl';

describe('AsblPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsblPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('affiche la fiche et la photo de l’artiste publié avec le rôle et la description ASBL', () => {
    const artist = fallbackArtists[0];
    const member = {
      artistId: artist.id,
      role: 'Coaching rap',
      description: 'Accompagnement **en studio**.',
    };
    const page = renderPage([{ ...member, artistId: 'artiste-absent' }, member]);
    const cards = page.querySelectorAll('.asbl-team-member');
    expect(page.querySelector('#asbl-team-title')?.textContent).toBe("L'équipe Highschool Surgery");
    expect(cards).toHaveLength(1);
    const card = cards[0];
    const link = card.querySelector('h3 a');
    expect(link?.textContent?.trim()).toBe(artist.name);
    expect(link?.getAttribute('href')).toBe(`/artistes/${artist.slug}`);
    expect(card.querySelector('img')?.getAttribute('src')).toBe(artist.image);
    expect(card.querySelector('.asbl-team-role')?.textContent?.trim()).toBe(member.role);
    expect(card.querySelector('hss-markdown-content strong')?.textContent).toBe('en studio');
  });

  it('masque l’équipe si aucune référence ne correspond à un artiste publié', () => {
    const page = renderPage([
      { artistId: 'artiste-absent', role: 'Coaching rap', description: 'Profil ASBL.' },
    ]);
    expect(page.querySelector('.asbl-team')).toBeNull();
    expect(page.querySelector('h1')?.textContent).toContain('ASBL');
    expect(page.querySelectorAll('.asbl-activity')).toHaveLength(3);
    expect(page.querySelector('.asbl-contact')).toBeNull();
  });

  it('normalise un numéro validé pour le lien téléphonique', () => {
    expect(contentPhoneHref('+32 (0)4 000 00 00')).toBe('tel:+32040000000');
    expect(contentPhoneHref('')).toBe('');
  });
});

function renderPage(members: readonly AsblTeamMember[]): HTMLElement {
  const fixture = TestBed.createComponent(AsblPage);
  Object.assign(fixture.componentInstance, {
    content: fallbackAsblContent,
    team: resolveAsblTeam(members, fallbackArtists),
    phoneHref: '',
  });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}
