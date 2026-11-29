import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { asblContent, localizeAsbl } from '../core/asbl';
import { LanguageService } from '../core/language.service';
import { MarkdownContent } from '../shared/markdown-content';

@Component({
  imports: [MarkdownContent, RouterLink],
  template: `
    @let page = content();
    @let text = copy();
    <article class="page asbl-page">
      @if (page.eyebrow.text) {
        <p class="eyebrow" [attr.lang]="page.eyebrow.lang">{{ page.eyebrow.text }}</p>
      }
      <h1 [attr.lang]="page.title.lang">{{ page.title.text }}</h1>
      @if (page.introduction.text) {
        <p class="intro" [attr.lang]="page.introduction.lang">{{ page.introduction.text }}</p>
      }
      @if (page.image) {
        <img
          class="asbl-main-image"
          [src]="page.image"
          [alt]="text.illustration(page.title.text)"
          width="1200"
          height="800"
        />
      }
      @if (page.presentation.text) {
        <section class="page-block asbl-markdown" aria-labelledby="asbl-presentation-title">
          <h2 id="asbl-presentation-title">{{ text.presentation }}</h2>
          <hss-markdown-content
            [content]="page.presentation.text"
            [attr.lang]="page.presentation.lang"
          />
        </section>
      }
      @if (page.missions.text) {
        <section class="page-block asbl-markdown" aria-labelledby="asbl-missions-title">
          <h2 id="asbl-missions-title">{{ text.missions }}</h2>
          <hss-markdown-content [content]="page.missions.text" [attr.lang]="page.missions.lang" />
        </section>
      }
      @for (activity of page.activities.items; track activity.title) {
        <section class="page-block asbl-activity" [class.has-image]="activity.image">
          @if (activity.image) {
            <img
              [src]="activity.image"
              [alt]="text.illustration(activity.title)"
              loading="lazy"
              width="800"
              height="600"
            />
          }
          <div class="asbl-activity-copy" [attr.lang]="page.activities.lang">
            <h2>{{ activity.title }}</h2>
            <hss-markdown-content [content]="activity.description" />
          </div>
        </section>
      }
      @if (page.team.length) {
        <section class="page-block asbl-team" aria-labelledby="asbl-team-title">
          <h2 id="asbl-team-title">{{ text.team }}</h2>
          @for (member of page.team; track member.artistId) {
            <article class="asbl-team-member">
              <img [src]="member.artist.image" alt="" loading="lazy" width="400" height="400" />
              <div class="asbl-team-copy">
                <h3>
                  <a class="text-link" [routerLink]="['/artistes', member.artist.slug]">
                    {{ member.artist.name }}
                  </a>
                </h3>
                <p class="asbl-team-role" [attr.lang]="member.role.lang">{{ member.role.text }}</p>
                <hss-markdown-content
                  [content]="member.description.text"
                  [attr.lang]="member.description.lang"
                />
              </div>
            </article>
          }
        </section>
      }
      @if (page.email || page.phone || page.externalLinks.items.length) {
        <section class="page-block asbl-contact" aria-labelledby="asbl-contact-title">
          <h2 id="asbl-contact-title">{{ text.contact }}</h2>
          <div class="asbl-contact-links">
            @if (page.email) {
              <a class="button" [href]="'mailto:' + page.email">{{ page.email }}</a>
            }
            @if (page.phone) {
              <a class="button" [href]="phoneHref">{{ page.phone }}</a>
            }
            @for (link of page.externalLinks.items; track link.url) {
              <a
                class="button"
                [href]="link.url"
                [attr.lang]="page.externalLinks.lang"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ link.label }} <span aria-hidden="true">↗</span>
              </a>
            }
          </div>
        </section>
      }
    </article>
  `,
  styleUrl: './asbl.scss',
})
export class AsblPage {
  private readonly languages = inject(LanguageService);
  protected readonly copy = this.languages.copy;
  protected readonly content = computed(() => localizeAsbl(asblContent, this.languages.language()));
  protected readonly phoneHref = contentPhoneHref(asblContent.phone);
}

export function contentPhoneHref(phone: string): string {
  return phone ? `tel:${phone.replace(/[^+\d]/g, '')}` : '';
}
