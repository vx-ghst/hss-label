import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { mediaProviderKeys } from '../core/external-media';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../core/language.service';
import { CONSENT_STORAGE_KEY, PrivacyConsent } from '../core/privacy-consent.service';
import { VisibleMediaObserver } from './media-viewport.testing';
import { YoutubePlayer } from './youtube-player';

describe('YoutubePlayer', () => {
  beforeEach(() => vi.stubGlobal('IntersectionObserver', VisibleMediaObserver));

  afterEach(() => {
    localStorage.removeItem(CONSENT_STORAGE_KEY);
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.documentElement.lang = 'fr';
    vi.unstubAllGlobals();
  });

  function setup(youtubeId = 'dQw4w9WgXcQ', thumbnail = '/media/test.webp') {
    const fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('contentKey', 'home-test');
    fixture.componentRef.setInput('youtubeId', youtubeId);
    fixture.componentRef.setInput('thumbnail', thumbnail);
    fixture.componentRef.setInput('title', 'Vidéo test');
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('autorise uniquement YouTube avec une action éclairée et laisse Play au visiteur', () => {
    const { fixture, element } = setup();
    const consent = TestBed.inject(PrivacyConsent);
    expect(element.querySelector('iframe')).toBeNull();
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/media/test.webp');
    expect(element.querySelector('.video-controls > p')).toBeNull();
    expect(
      element.querySelector('a[href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"]'),
    ).not.toBeNull();

    const trigger = element.querySelector<HTMLButtonElement>('.video-activation')!;
    expect(trigger.textContent?.trim()).toBe('Autoriser le lecteur YouTube');
    expect(
      element.querySelector('#' + trigger.getAttribute('aria-describedby'))?.textContent,
    ).toContain('adresse IP');
    expect(element.querySelector('hss-embed-privacy-notice a')?.getAttribute('href')).toBe(
      'https://policies.google.com/privacy?hl=fr',
    );
    trigger.click();
    fixture.detectChanges();

    const iframe = element.querySelector('iframe')!;
    expect(iframe.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&rel=0');
    expect(iframe.title).toContain('Vidéo test');
    expect(iframe.getAttribute('allow')).not.toContain('autoplay');
    expect(consent.choice()?.media).toEqual(['youtube']);
    expect(element.querySelector('.video-activation')).toBeNull();
    expect(element.querySelector('.video-controls > p')).toBeNull();
    consent.save({ statistics: false, marketing: false });
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    expect(element.querySelector('img')).not.toBeNull();
  });

  it('garde uniquement le lien direct sous le lecteur après un accord complet', () => {
    const { fixture, element } = setup();
    TestBed.inject(PrivacyConsent).save({
      statistics: true,
      marketing: true,
      media: mediaProviderKeys,
    });
    fixture.detectChanges();

    const controls = element.querySelector('.video-controls')!;
    expect(element.querySelector('iframe')).not.toBeNull();
    expect(controls.querySelector('p, button, hss-embed-privacy-notice')).toBeNull();
    expect(controls.querySelector('a')?.textContent?.trim()).toContain('Ouvrir dans YouTube');
  });

  it('affiche la miniature locale sans bouton pour un identifiant YouTube invalide', () => {
    const { element } = setup('bad?autoplay=1');
    expect(element.querySelector('.video-thumbnail')).not.toBeNull();
    expect(element.querySelector('button, iframe')).toBeNull();
  });

  it('écarte une miniature distante, puis charge le lecteur autorisé même sans image', () => {
    const { fixture, element } = setup(
      'dQw4w9WgXcQ',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    );
    expect(element.querySelector('img, iframe')).toBeNull();
    element.querySelector('button')?.click();
    fixture.detectChanges();
    expect(element.querySelector('iframe')?.src).toContain('youtube-nocookie.com');
    expect(element.querySelector('.video-controls > p')).toBeNull();

    element.querySelector('iframe')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toContain(
      'utilisez le lien direct',
    );
    expect(element.querySelector('a[href^="https://www.youtube.com/watch"]')).not.toBeNull();

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    expect(element.querySelector('iframe')).not.toBeNull();
    expect(element.querySelector('.video-controls > p')).toBeNull();
  });

  it('démonte le lecteur inactif ou hors écran et recharge le lecteur autorisé à son retour', () => {
    const { fixture, element } = setup();
    TestBed.inject(PrivacyConsent).save({
      statistics: false,
      marketing: false,
      media: ['youtube'],
    });
    const surface = element.querySelector('.video-surface')!;
    VisibleMediaObserver.setVisible(surface, false);
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    VisibleMediaObserver.setVisible(surface, true);
    fixture.detectChanges();
    expect(element.querySelector('iframe')).not.toBeNull();

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    expect(element.querySelector('iframe')).toBeNull();
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    expect(element.querySelector('iframe')).not.toBeNull();
  });

  it('traduit les informations et réutilise l’autorisation sur une autre fiche artiste', () => {
    const { fixture, element } = setup();
    TestBed.inject(LanguageService).select('en');
    fixture.detectChanges();
    const trigger = element.querySelector<HTMLButtonElement>('.video-activation')!;
    expect(trigger.textContent?.trim()).toBe('Allow the YouTube player');
    expect(element.querySelector('hss-embed-privacy-notice a')?.getAttribute('href')).toBe(
      'https://policies.google.com/privacy?hl=en',
    );
    trigger.click();
    fixture.detectChanges();
    fixture.componentRef.setInput('contentKey', 'artist-two-test');
    fixture.detectChanges();
    expect(element.querySelector('iframe')).not.toBeNull();
  });
});
