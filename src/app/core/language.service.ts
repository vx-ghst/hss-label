import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  DOCUMENT,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { messages } from './messages';
import type { SiteLocale } from './site-settings';

export const LANGUAGE_STORAGE_KEY = 'hss-language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly current = signal<SiteLocale>('fr');
  private hasSelectedLanguage = false;

  readonly language = this.current.asReadonly();
  readonly copy = computed(() => messages[this.language()]);

  constructor() {
    // Keep the first client render identical to the French prerendered HTML.
    afterNextRender(() => {
      if (!this.browser || this.hasSelectedLanguage) return;

      let saved: string | null | undefined;
      try {
        saved = this.document.defaultView?.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      } catch {
        // The switch still works when the browser blocks storage.
      }
      this.applyLanguage(saved === 'en' ? 'en' : 'fr');
    });
  }

  select(language: SiteLocale): void {
    if (!this.browser) return;

    this.hasSelectedLanguage = true;
    this.applyLanguage(language);
    try {
      this.document.defaultView?.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Keep the current language even when it cannot be persisted.
    }
  }

  private applyLanguage(language: SiteLocale): void {
    this.current.set(language);
    this.document.documentElement.lang = language;
  }
}
