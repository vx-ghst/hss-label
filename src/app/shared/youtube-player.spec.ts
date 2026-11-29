import { TestBed } from '@angular/core/testing';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../core/language.service';
import { YoutubePlayer } from './youtube-player';

describe('YoutubePlayer', () => {
  afterEach(() => {
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.documentElement.lang = 'fr';
  });

  it('ne charge le lecteur qu’après une action de l’utilisateur', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-test');
    fixture.componentRef.setInput('youtubeId', 'dQw4w9WgXcQ');
    fixture.componentRef.setInput('thumbnail', '/media/test.webp');
    fixture.componentRef.setInput('title', 'Vidéo test');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('iframe')).toBeNull();
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/media/test.webp');
    expect(
      element.querySelector('a[href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"]'),
    ).not.toBeNull();

    const trigger = element.querySelector<HTMLButtonElement>('.video-activation')!;
    expect(trigger.textContent?.trim()).toBe('Lire sur YouTube');
    expect(
      element.querySelector(`#${trigger.getAttribute('aria-describedby')}`)?.textContent,
    ).toContain('adresse IP');
    expect(element.querySelector('hss-embed-privacy-notice a')?.getAttribute('href')).toBe(
      'https://policies.google.com/privacy?hl=fr',
    );
    trigger.click();
    fixture.detectChanges();

    const iframe = element.querySelector('iframe') as HTMLIFrameElement;
    expect(iframe.src).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(iframe.title).toContain('Vidéo test');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    trigger.click();
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('affiche seulement la miniature lorsqu’aucun identifiant YouTube n’est disponible', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-fallback');
    fixture.componentRef.setInput('thumbnail', '/media/fallback.webp');
    fixture.componentRef.setInput('title', 'Aperçu');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.video-thumbnail')).not.toBeNull();
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('iframe')).toBeNull();
  });

  it('écarte une miniature distante tout en gardant le bouton de lecture', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-distant');
    fixture.componentRef.setInput('youtubeId', 'dQw4w9WgXcQ');
    fixture.componentRef.setInput('thumbnail', 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    fixture.componentRef.setInput('title', 'Aperçu');
    fixture.detectChanges();

    const player: HTMLElement = fixture.nativeElement;
    expect(player.querySelector('img, iframe')).toBeNull();
    player.querySelector('button')?.click();
    fixture.detectChanges();
    expect(player.querySelector('iframe')?.src).toContain('youtube-nocookie.com');
  });

  it('refuse un identifiant injecté invalide avant de construire l’URL du lecteur', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-invalid');
    fixture.componentRef.setInput('youtubeId', 'bad?autoplay=1');
    fixture.componentRef.setInput('thumbnail', '/media/fallback.webp');
    fixture.componentRef.setInput('title', 'Aperçu');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('iframe')).toBeNull();
  });

  it('garde la lecture disponible lorsque la miniature échoue', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-missing');
    fixture.componentRef.setInput('youtubeId', 'dQw4w9WgXcQ');
    fixture.componentRef.setInput('thumbnail', '/media/absente.webp');
    fixture.componentRef.setInput('title', 'Vidéo test');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    element.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(element.querySelector('img')).toBeNull();

    element.querySelector('button')?.click();
    fixture.detectChanges();
    expect(element.querySelector('iframe')?.src).toContain(
      'https://www.youtube-nocookie.com/embed/',
    );
  });

  it('retire le lecteur lorsqu’une autre diapositive devient active', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-active');
    fixture.componentRef.setInput('youtubeId', 'dQw4w9WgXcQ');
    fixture.componentRef.setInput('thumbnail', '/media/test.webp');
    fixture.componentRef.setInput('title', 'Vidéo test');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.video-activation') as HTMLButtonElement).click();
    fixture.detectChanges();

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).toBeNull();
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).toBeNull();
  });

  it('traduit l’activation et referme le même clip sur une autre fiche artiste', async () => {
    await TestBed.configureTestingModule({ imports: [YoutubePlayer] }).compileComponents();
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'artist-one-test');
    fixture.componentRef.setInput('youtubeId', 'dQw4w9WgXcQ');
    fixture.componentRef.setInput('thumbnail', '/media/test.webp');
    fixture.componentRef.setInput('title', 'Video');
    TestBed.inject(LanguageService).select('en');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const trigger = element.querySelector<HTMLButtonElement>('.video-activation')!;
    expect(trigger.textContent?.trim()).toBe('Play on YouTube');
    expect(element.querySelector('hss-embed-privacy-notice a')?.getAttribute('href')).toBe(
      'https://policies.google.com/privacy?hl=en',
    );
    trigger.click();
    fixture.detectChanges();
    expect(element.querySelector('iframe')).not.toBeNull();
    fixture.componentRef.setInput('contentKey', 'artist-two-test');
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
