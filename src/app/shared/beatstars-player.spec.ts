import { TestBed } from '@angular/core/testing';
import { type MediaProvider } from '../core/external-media';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../core/language.service';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import { BeatStarsPlayer } from './beatstars-player';

const settings = { url: 'https://highschoolsurgery.beatstars.com', storeId: '153360' };
const src = 'https://player.beatstars.com/?storeId=153360';

function render(input = settings) {
  const fixture = TestBed.createComponent(BeatStarsPlayer);
  fixture.componentRef.setInput('settings', input);
  fixture.detectChanges();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const consent = TestBed.inject(PrivacyConsent);
  return {
    fixture,
    root,
    consent,
    toggle: () => root.querySelector<HTMLButtonElement>('button')!,
    frame: () => root.querySelector('iframe'),
    saveMedia: (media: MediaProvider[]) => {
      consent.save({ statistics: false, marketing: false, media });
      fixture.detectChanges();
    },
  };
}

afterEach(() => {
  TestBed.resetTestingModule();
  vi.useRealTimers();
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  localStorage.removeItem(LANGUAGE_STORAGE_KEY);
  document.documentElement.lang = 'fr';
});

it('garde la Pro Page accessible et attend un clic même après un consentement global', () => {
  const { root, fixture, frame, toggle, saveMedia } = render();
  expect(frame()).toBeNull();
  const proPage = root.querySelector(`a[href="${settings.url}"]`)!;
  expect(proPage.textContent?.trim()).toContain('Voir la boutique complète');
  expect(proPage.getAttribute('rel')).toBe('noopener noreferrer');
  expect(toggle().getAttribute('aria-describedby')).toBe('beatstars-privacy');
  expect(root.querySelector('#beatstars-privacy')?.textContent).toContain('BeatStars');

  saveMedia(['spotify', 'appleMusic', 'youtube', 'tooFm', 'beatstars']);
  expect(frame()).toBeNull();
  TestBed.inject(LanguageService).select('en');
  fixture.detectChanges();
  expect(proPage.textContent).toContain('View the full store');
  toggle().click();
  fixture.detectChanges();
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(frame()?.getAttribute('height')).toBe('800');
  expect(frame()?.getAttribute('width')).toBe('100%');
  expect(frame()?.title).toBe('HighSchool Surgery catalogue · BeatStars Blaze Player');
  expect(toggle().getAttribute('aria-expanded')).toBe('true');
  expect(root.textContent).toContain('If the player does not appear');
});

it('accorde seulement BeatStars, conserve le focus et ferme le cadre sans toucher aux autres choix', () => {
  const { root, fixture, consent, frame, toggle, saveMedia } = render();
  saveMedia(['spotify', 'appleMusic', 'youtube', 'tooFm']);
  const button = toggle();
  button.focus();
  button.click();
  fixture.detectChanges();
  expect(document.activeElement).toBe(button);
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(consent.choice()?.media).toEqual([
    'spotify',
    'appleMusic',
    'youtube',
    'tooFm',
    'beatstars',
  ]);

  button.click();
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector(`a[href="${settings.url}"]`)).not.toBeNull();
  expect(document.activeElement).toBe(button);
  expect(consent.allowsMedia('beatstars')).toBe(true);
});

it('retire le lecteur au retrait du consentement et attend une nouvelle action', () => {
  const { fixture, frame, toggle, saveMedia } = render();
  toggle().click();
  fixture.detectChanges();
  expect(frame()).not.toBeNull();
  saveMedia(['youtube']);
  expect(frame()).toBeNull();
  saveMedia(['youtube', 'beatstars']);
  expect(frame()).toBeNull();
});

it('propose un nouvel essai et la Pro Page si le cadre échoue ou expire', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const { fixture, frame, root, toggle } = render();
  toggle().click();
  fixture.detectChanges();
  frame()!.dispatchEvent(new Event('error'));
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector('[role="status"]')?.textContent).toContain('n’a pas pu se charger');
  expect(root.querySelector(`a[href="${settings.url}"]`)).not.toBeNull();

  toggle().click();
  fixture.detectChanges();
  expect(frame()).not.toBeNull();
  vi.advanceTimersByTime(15_000);
  fixture.detectChanges();
  expect(frame()).toBeNull();

  toggle().click();
  fixture.detectChanges();
  frame()!.dispatchEvent(new Event('load'));
  fixture.detectChanges();
  vi.advanceTimersByTime(15_000);
  fixture.detectChanges();
  expect(frame()).not.toBeNull();
  expect(root.querySelector('[role="status"]')).toBeNull();
  expect(root.textContent).toContain('Si le lecteur ne s’affiche pas');
});

it('omet le lecteur et les liens vides en cas de configuration partielle', () => {
  const { fixture, root, frame, toggle } = render({ ...settings, storeId: '' });
  expect(toggle()).toBeNull();
  expect(frame()).toBeNull();
  expect(root.querySelectorAll('a')).toHaveLength(1);
  fixture.componentRef.setInput('settings', { url: '', storeId: settings.storeId });
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector('a')).toBeNull();
  expect(root.textContent).toContain('momentanément indisponible');
});
