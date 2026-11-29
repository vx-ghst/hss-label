import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { mediaProviderKeys, type MediaProvider } from '../core/external-media';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../core/language.service';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import type { BeatStarsSettings } from '../core/site-settings';
import { BeatStarsPlayer } from './beatstars-player';
import { VisibleMediaObserver } from './media-viewport.testing';

const settings = { url: 'https://highschoolsurgery.beatstars.com', storeId: '153360' };
const src = 'https://player.beatstars.com/?storeId=153360';

class HiddenMediaObserver extends VisibleMediaObserver {
  protected override readonly initiallyVisible = false;
}

@Component({
  imports: [BeatStarsPlayer],
  template: `<hss-beatstars-player [settings]="settings()" />`,
})
class PlayerHost {
  readonly settings = input.required<BeatStarsSettings>();
}

beforeEach(() => vi.stubGlobal('IntersectionObserver', HiddenMediaObserver));

function render(input = settings) {
  const fixture = TestBed.createComponent(PlayerHost);
  fixture.componentRef.setInput('settings', input);
  fixture.detectChanges();
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement.querySelector('hss-beatstars-player');
  const consent = TestBed.inject(PrivacyConsent);
  return {
    fixture,
    root,
    consent,
    toggle: () => root.querySelector<HTMLButtonElement>('button')!,
    frame: () => root.querySelector('iframe'),
    setVisible: (visible: boolean) => {
      VisibleMediaObserver.setVisible(root, visible);
      fixture.detectChanges();
    },
    saveMedia: (media: MediaProvider[]) => {
      consent.save({ statistics: false, marketing: false, media });
      fixture.detectChanges();
    },
  };
}

afterEach(() => {
  TestBed.resetTestingModule();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  localStorage.removeItem(LANGUAGE_STORAGE_KEY);
  document.documentElement.lang = 'fr';
});

it('charge le lecteur à la première entrée dans le viewport après Tout accepter', () => {
  const { root, fixture, frame, toggle, saveMedia, setVisible } = render();
  expect(frame()).toBeNull();
  const proPage = root.querySelector(`a[href="${settings.url}"]`)!;
  expect(proPage.textContent?.trim()).toContain('Voir la boutique complète');
  expect(proPage.getAttribute('rel')).toBe('noopener noreferrer');
  expect(toggle().getAttribute('aria-describedby')).toBe('beatstars-privacy');
  expect(root.querySelector('#beatstars-privacy')?.textContent).toContain('BeatStars');

  saveMedia(mediaProviderKeys);
  expect(frame()).toBeNull();
  expect(root.querySelector('#beatstars-privacy')).toBeNull();
  setVisible(true);
  expect(frame()?.title).toBe('Catalogue HighSchool Surgery · BeatStars Blaze Player');
  expect(root.textContent).not.toContain(
    'Si le lecteur ne s’affiche pas, utilisez le lien direct.',
  );

  TestBed.inject(LanguageService).select('en');
  fixture.detectChanges();
  expect(proPage.textContent).toContain('View the full store');
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(frame()?.getAttribute('height')).toBe('800');
  expect(frame()?.getAttribute('width')).toBe('100%');
  expect(frame()?.title).toBe('HighSchool Surgery catalogue · BeatStars Blaze Player');
  expect(toggle().getAttribute('aria-expanded')).toBe('true');
  expect(root.textContent).not.toContain('If the player does not appear, use the direct link.');
});

it('charge BeatStars si seul ce fournisseur est sélectionné dans les préférences', () => {
  const { consent, frame, saveMedia, setVisible } = render();
  setVisible(true);
  expect(frame()).toBeNull();
  saveMedia(['beatstars']);
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(consent.choice()?.media).toEqual(['beatstars']);
});

it('respecte Tout refuser et autorise BeatStars seul depuis le Beatstore', () => {
  const { fixture, consent, frame, toggle, saveMedia, setVisible } = render();
  setVisible(true);
  saveMedia([]);
  expect(frame()).toBeNull();
  const button = toggle();
  button.focus();
  button.click();
  fixture.detectChanges();
  expect(document.activeElement).toBe(button);
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(consent.choice()).toMatchObject({
    media: ['beatstars'],
    statistics: false,
    marketing: false,
  });
});

it('restaure un accord enregistré et attend que le lecteur redevienne visible', () => {
  const initial = render();
  initial.saveMedia(['beatstars']);
  const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
  expect(stored).not.toBeNull();
  initial.fixture.destroy();
  TestBed.resetTestingModule();

  const reloaded = render();
  expect(reloaded.consent.allowsMedia('beatstars')).toBe(true);
  expect(reloaded.frame()).toBeNull();
  reloaded.setVisible(true);
  expect(reloaded.frame()?.getAttribute('src')).toBe(src);
  expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe(stored);
});

it('conserve la fermeture manuelle pendant le défilement et permet de rouvrir sans nouvelle autorisation', () => {
  const { root, fixture, consent, frame, toggle, saveMedia, setVisible } = render();
  setVisible(true);
  saveMedia(['spotify', 'beatstars']);
  expect(frame()).not.toBeNull();
  const allowMedia = vi.spyOn(consent, 'allowMedia');
  const button = toggle();
  button.focus();
  button.click();
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector(`a[href="${settings.url}"]`)).not.toBeNull();
  expect(document.activeElement).toBe(button);
  expect(consent.allowsMedia('beatstars')).toBe(true);
  expect(button.textContent?.trim()).toBe('Ouvrir le lecteur BeatStars');
  setVisible(false);
  setVisible(true);
  saveMedia(['youtube', 'beatstars']);
  expect(frame()).toBeNull();
  expect(root.querySelector('#beatstars-privacy')).toBeNull();
  button.click();
  fixture.detectChanges();
  expect(frame()?.getAttribute('src')).toBe(src);
  expect(allowMedia).not.toHaveBeenCalled();
});

it('retire le lecteur lors d’une révocation et attend un nouvel accord BeatStars', () => {
  const { consent, frame, saveMedia, setVisible } = render();
  setVisible(true);
  saveMedia(['spotify', 'appleMusic', 'youtube', 'tooFm', 'beatstars']);
  expect(frame()).not.toBeNull();
  const otherMedia = ['spotify', 'appleMusic', 'youtube', 'tooFm'] as const;
  saveMedia([...otherMedia]);
  expect(consent.choice()?.media).toEqual(otherMedia);
  setVisible(false);
  setVisible(true);
  expect(frame()).toBeNull();
  saveMedia([...otherMedia, 'beatstars']);
  expect(frame()?.getAttribute('src')).toBe(src);
});

it('propose un nouvel essai et la Pro Page si le cadre échoue ou expire', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const { fixture, frame, root, toggle, setVisible } = render();
  setVisible(true);
  toggle().click();
  fixture.detectChanges();
  frame()!.dispatchEvent(new Event('error'));
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector('[role="status"]')?.textContent).toContain('n’a pas pu se charger');
  expect(root.querySelector(`a[href="${settings.url}"]`)).not.toBeNull();
  setVisible(false);
  setVisible(true);
  expect(frame()).toBeNull();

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
  expect(root.textContent).not.toContain('Si le lecteur ne s’affiche pas');
});

it('omet le lecteur et les liens vides en cas de configuration partielle', () => {
  const { fixture, root, frame, toggle, saveMedia, setVisible } = render({
    ...settings,
    storeId: '',
  });
  setVisible(true);
  saveMedia(['beatstars']);
  expect(toggle()).toBeNull();
  expect(frame()).toBeNull();
  expect(root.querySelectorAll('a')).toHaveLength(1);
  fixture.componentRef.setInput('settings', { url: '', storeId: settings.storeId });
  fixture.detectChanges();
  expect(frame()).toBeNull();
  expect(root.querySelector('a')).toBeNull();
  expect(root.textContent).toContain('momentanément indisponible');
});
