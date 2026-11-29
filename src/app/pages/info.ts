import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { InfoPageKey } from '../app.routes';
import { LanguageService } from '../core/language.service';

@Component({
  imports: [RouterLink],
  template: `
    <article class="page">
      <h1>{{ copy()[page()] }}</h1>
      @if (page() === 'notFound') {
        <a routerLink="/" fragment="home">{{ copy().backHome }}</a>
      } @else {
        <p class="intro">{{ copy().legalPlaceholder }}</p>
      }
    </article>
  `,
})
export class InfoPage {
  readonly page = input.required<InfoPageKey>();
  protected readonly copy = inject(LanguageService).copy;
}
