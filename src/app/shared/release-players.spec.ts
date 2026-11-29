import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ReleasePlatformPlayer } from './release-platform-player';
import { ReleasePreviewPlayer } from './release-preview-player';

const spotifyUrl = 'https://open.spotify.com/album/4zKj7Q8J3R9lj8MqWmSqCa';
const appleMusicUrl = 'https://music.apple.com/be/album/freestyle-1-single/6829084269';

describe('lecteurs de sorties', () => {
  it('charge un seul lecteur après interaction et garde les liens directs en cas d’échec', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', { spotifyUrl, appleMusicUrl });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('iframe')).toBeNull();
    expect(
      Array.from(
        root.querySelectorAll<HTMLAnchorElement>('.platform-actions a'),
        (link) => link.href,
      ),
    ).toEqual([spotifyUrl, appleMusicUrl]);

    const [spotify, apple] = root.querySelectorAll('button');
    expect(spotify.textContent?.trim()).toBe('Activer le lecteur Spotify');
    expect(apple.textContent?.trim()).toBe('Activer le lecteur Apple Music');
    expect(root.querySelector('#embed-privacy-spotify')?.textContent).toContain('cookies');
    expect(root.querySelector('#embed-privacy-appleMusic a')?.getAttribute('href')).toContain(
      '/apple-music/',
    );
    spotify.click();
    fixture.detectChanges();
    expect(new URL(root.querySelector('iframe')!.src).hostname).toBe('open.spotify.com');
    apple.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('iframe')).toHaveLength(1);
    expect(new URL(root.querySelector('iframe')!.src).hostname).toBe('embed.music.apple.com');
    root.querySelector('iframe')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('iframe')).toBeNull();
    expect(root.querySelectorAll('.platform-actions a')).toHaveLength(2);
    apple.click();
    fixture.detectChanges();
    expect(root.querySelector('iframe')).not.toBeNull();
    apple.click();
    fixture.detectChanges();
    expect(root.querySelector('iframe')).toBeNull();
  });

  it('masque les plateformes non configurées ou invalides', () => {
    const fixture = TestBed.createComponent(ReleasePlatformPlayer);
    fixture.componentRef.setInput('release', {
      spotifyUrl: 'https://example.org/embed',
      appleMusicUrl: '',
    });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('iframe, button, a')).toBeNull();
  });

  it('utilise uniquement les extraits renseignés et démarre sur un clic', () => {
    const fixture = TestBed.createComponent(ReleasePreviewPlayer);
    fixture.componentRef.setInput('previews', []);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('audio')).toBeNull();
    fixture.componentRef.setInput('previews', [{ title: 'Extrait', file: '/media/extrait.mp3' }]);
    fixture.detectChanges();
    const media = root.querySelector('audio')!;
    const play = vi.spyOn(media, 'play').mockResolvedValue(undefined);
    expect(media.autoplay).toBe(false);
    expect(media.preload).toBe('none');
    expect(media.getAttribute('src')).toBe('/media/extrait.mp3');
    expect(play).not.toHaveBeenCalled();
    root.querySelector('button')!.click();
    expect(play).toHaveBeenCalledOnce();
    media.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('[role="status"]')).not.toBeNull();
  });
});
