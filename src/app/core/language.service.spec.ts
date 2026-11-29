import { Component, inject, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LanguageService, LANGUAGE_STORAGE_KEY } from './language.service';

@Component({ template: `{{ language() }}` })
class LanguageProbe {
  readonly language = inject(LanguageService).language;
}

describe('LanguageService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.documentElement.lang = 'fr';
  });

  it('démarre en français puis bascule et mémorise la langue dans les deux sens', () => {
    const languages = TestBed.inject(LanguageService);
    expect(languages.language()).toBe('fr');
    languages.select('en');
    expect(languages.language()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    languages.select('fr');
    expect(languages.language()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fr');
  });

  it('restaure la préférence après le premier rendu français', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    const languages = TestBed.inject(LanguageService);
    expect(languages.language()).toBe('fr');

    const fixture = TestBed.createComponent(LanguageProbe);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(languages.language()).toBe('en');
    expect(fixture.nativeElement.textContent).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('conserve le français au serveur sans lire ou écrire la préférence du navigateur', () => {
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const languages = TestBed.inject(LanguageService);
    const fixture = TestBed.createComponent(LanguageProbe);
    fixture.detectChanges();
    languages.select('en');

    expect(languages.language()).toBe('fr');
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it('permet de changer de langue même si le stockage est bloqué', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const languages = TestBed.inject(LanguageService);
    expect(() => languages.select('en')).not.toThrow();
    expect(languages.language()).toBe('en');
  });
});
