import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { AsblTeamMember } from '../core/asbl.model';
import { fallbackAsblContent, localizeAsbl } from '../core/asbl';
import { fallbackArtists } from '../core/content';
import { LanguageService } from '../core/language.service';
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

  it('met à jour les titres et les rôles, et indique le français en cas de repli', () => {
    const artistId = fallbackArtists[0].id;
    const member = { artistId, role: 'Coaching rap', description: 'Description en français.' };
    const fixture = TestBed.createComponent(AsblPage);
    const languages = TestBed.inject(LanguageService);
    const source = {
      ...fallbackAsblContent,
      team: [member],
      translations: {
        en: {
          ...fallbackAsblContent,
          title: 'The Nonprofit Association',
          team: [{ artistId, role: 'Rap coach', description: '' }],
        },
      },
    };
    Object.assign(fixture.componentInstance, {
      content: computed(() => localizeAsbl(source, languages.language(), fallbackArtists)),
    });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('.asbl-team-role')?.textContent).toBe('Coaching rap');

    languages.select('en');
    fixture.detectChanges();
    expect(page.querySelector('h1')?.textContent).toBe('The Nonprofit Association');
    expect(page.querySelector('#asbl-team-title')?.textContent).toBe('The Highschool Surgery team');
    expect(page.querySelector('.asbl-team-role')?.textContent).toBe('Rap coach');
    expect(page.querySelector('.asbl-team-member hss-markdown-content')?.getAttribute('lang')).toBe(
      'fr',
    );
    languages.select('fr');
  });
});

function renderPage(members: readonly AsblTeamMember[]): HTMLElement {
  const fixture = TestBed.createComponent(AsblPage);
  Object.assign(fixture.componentInstance, {
    content: () => localizeAsbl({ ...fallbackAsblContent, team: members }, 'fr', fallbackArtists),
    phoneHref: '',
  });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}
