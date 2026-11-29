import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { InfoPageKey } from '../app.routes';
import { LanguageService } from '../core/language.service';
import { legalDocuments } from '../core/legal-content';
import { MarkdownContent } from '../shared/markdown-content';

@Component({
  imports: [RouterLink, MarkdownContent],
  template: `
    <article class="page">
      <h1>{{ copy()[page()] }}</h1>
      @if (page() === 'notFound') {
        <a routerLink="/" fragment="home">{{ copy().backHome }}</a>
      } @else if (legalDocument(); as document) {
        @for (section of document.sections; track $index) {
          <section class="page-block">
            <h2>{{ section.heading }}</h2>
            <hss-markdown-content [content]="section.body" />
          </section>
        }
      } @else {
        <p class="intro">
          {{ page() === 'legalNotice' ? copy().legalNoticePending : copy().privacyPending }}
        </p>
        <a class="text-link" routerLink="/asbl">{{ copy().legalContact }}</a>
      }
    </article>
  `,
})
export class InfoPage {
  readonly page = input.required<InfoPageKey>();
  private readonly languages = inject(LanguageService);
  protected readonly copy = this.languages.copy;
  protected readonly legalDocument = computed(() => {
    const page = this.page();
    const document =
      page === 'notFound' ? undefined : legalDocuments[page][this.languages.language()];
    return document?.sections.length ? document : undefined;
  });
}
