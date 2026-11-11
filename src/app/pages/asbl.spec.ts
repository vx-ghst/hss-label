import { TestBed } from '@angular/core/testing';
import { AsblPage, contentPhoneHref } from './asbl';

describe('AsblPage', () => {
  it('affiche le fallback provisoire sans coordonnées fictives', async () => {
    await TestBed.configureTestingModule({ imports: [AsblPage] }).compileComponents();
    const fixture = TestBed.createComponent(AsblPage);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toContain('ASBL');
    expect(page.querySelectorAll('.asbl-activity')).toHaveLength(3);
    expect(page.querySelector('.asbl-contact')).toBeNull();
    expect(page.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it('normalise un numéro validé pour le lien téléphonique', () => {
    expect(contentPhoneHref('+32 (0)4 000 00 00')).toBe('tel:+32040000000');
    expect(contentPhoneHref('')).toBe('');
  });
});
