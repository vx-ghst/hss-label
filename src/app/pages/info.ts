import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { InfoPageKey } from '../app.routes';
import { LanguageService } from '../core/language.service';
import { LEGAL_UPDATED_ON, legalDocuments } from '../core/legal-content';
import { formatDateOnly } from '../core/localized-content';
import { MarkdownContent } from '../shared/markdown-content';
import { OPEN_PRIVACY_PREFERENCES } from '../shared/privacy-preferences';

@Component({
  imports: [RouterLink, MarkdownContent],
  styles: `
    .legal-page {
      max-inline-size: calc(72ch + 2 * var(--gutter));
    }

    .legal-page .page-block {
      margin-block-start: clamp(1.5rem, 4vw, 2.5rem);
    }

    .legal-page .page-block h2 {
      font-size: clamp(1.75rem, 4vw, 2.65rem);
    }

    .legal-page button {
      cursor: pointer;
    }
  `,
  template: `
    <article class="page" [class.legal-page]="page() !== 'notFound'">
      <h1>{{ copy()[page()] }}</h1>
      @if (page() === 'notFound') {
        <a routerLink="/" fragment="home">{{ copy().backHome }}</a>
      } @else if (legalDocument(); as document) {
        <p>
          {{ copy().legalUpdatedOn }} <time [attr.datetime]="updatedOn">{{ updatedLabel() }}</time>
        </p>
        @for (section of document.sections; track section.heading) {
          <section class="page-block">
            <h2>{{ section.heading }}</h2>
            <hss-markdown-content [content]="section.body" />
            @if (section.privacyPreferences) {
              <button
                type="button"
                class="button"
                aria-haspopup="dialog"
                aria-controls="privacy-preferences"
                (click)="openPrivacyPreferences()"
              >
                {{ copy().privacyPreferences }}
              </button>
            }
          </section>
        }
        @if (page() === 'legalNotice') {
          <p class="page-block">
            <a class="text-link" routerLink="/confidentialite">{{ copy().privacyPolicyLink }}</a>
          </p>
        }
      }
    </article>
  `,
})
export class InfoPage {
  readonly page = input.required<InfoPageKey>();
  private readonly languages = inject(LanguageService);
  protected readonly openPrivacyPreferences = inject(OPEN_PRIVACY_PREFERENCES);
  protected readonly copy = this.languages.copy;
  protected readonly updatedOn = LEGAL_UPDATED_ON;
  protected readonly updatedLabel = computed(() =>
    formatDateOnly(this.updatedOn, this.languages.language()),
  );
  protected readonly legalDocument = computed(() => {
    const page = this.page();
    return page === 'notFound' ? undefined : legalDocuments[page][this.languages.language()];
  });
}
