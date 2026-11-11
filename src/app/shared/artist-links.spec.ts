import { TestBed } from '@angular/core/testing';
import { ArtistLinks, validExternalArtistLinks } from './artist-links';

describe('ArtistLinks', () => {
  it('renders every valid external link with safe attributes', async () => {
    await TestBed.configureTestingModule({ imports: [ArtistLinks] }).compileComponents();
    const fixture = TestBed.createComponent(ArtistLinks);
    fixture.componentRef.setInput('artistName', 'Artiste test');
    fixture.componentRef.setInput('links', [
      { label: 'Spotify', url: 'https://open.spotify.com/artist/test' },
      { label: 'SoundCloud', url: 'http://soundcloud.com/test' },
      { label: 'Dangereux', url: 'javascript:alert(1)' },
      { label: '', url: 'https://example.com' },
    ]);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const links = Array.from(element.querySelectorAll('a'));
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Spotify ↗', 'SoundCloud ↗']);
    expect(links.every((link) => link.target === '_blank')).toBe(true);
    expect(links.every((link) => link.rel === 'noopener noreferrer')).toBe(true);
    expect(element.querySelector('nav')?.getAttribute('aria-label')).toContain('Artiste test');
  });

  it('does not render navigation when links are absent or invalid', async () => {
    await TestBed.configureTestingModule({ imports: [ArtistLinks] }).compileComponents();
    const fixture = TestBed.createComponent(ArtistLinks);
    fixture.componentRef.setInput('links', [{ label: 'Invalide', url: 'not-a-url' }]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
  });

  it('normalizes whitespace without mutating the source', () => {
    const source = [{ label: ' Instagram ', url: ' https://instagram.com/example ' }] as const;

    expect(validExternalArtistLinks(source)).toEqual([
      { label: 'Instagram', url: 'https://instagram.com/example' },
    ]);
    expect(source[0].label).toBe(' Instagram ');
  });
});
