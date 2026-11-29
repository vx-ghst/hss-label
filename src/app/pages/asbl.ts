import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { asblContent, resolveAsblTeam } from '../core/asbl';
import { MarkdownContent } from '../shared/markdown-content';

@Component({
  imports: [MarkdownContent, RouterLink],
  template: `
    <article class="page asbl-page">
      @if (content.eyebrow) {
        <p class="eyebrow">{{ content.eyebrow }}</p>
      }
      <h1>{{ content.title }}</h1>
      @if (content.introduction) {
        <p class="intro">{{ content.introduction }}</p>
      }
      @if (content.image) {
        <img
          class="asbl-main-image"
          [src]="content.image"
          [alt]="'Illustration de ' + content.title"
          width="1200"
          height="800"
        />
      }
      @if (content.presentation) {
        <section class="page-block asbl-markdown" aria-labelledby="asbl-presentation-title">
          <h2 id="asbl-presentation-title">Présentation</h2>
          <hss-markdown-content [content]="content.presentation" />
        </section>
      }
      @if (content.missions) {
        <section class="page-block asbl-markdown" aria-labelledby="asbl-missions-title">
          <h2 id="asbl-missions-title">Missions</h2>
          <hss-markdown-content [content]="content.missions" />
        </section>
      }
      @for (activity of content.activities; track activity.title) {
        <section class="page-block asbl-activity" [class.has-image]="activity.image">
          @if (activity.image) {
            <img
              [src]="activity.image"
              [alt]="'Illustration : ' + activity.title"
              loading="lazy"
              width="800"
              height="600"
            />
          }
          <div class="asbl-activity-copy">
            <h2>{{ activity.title }}</h2>
            <hss-markdown-content [content]="activity.description" />
          </div>
        </section>
      }
      @if (team.length) {
        <section class="page-block asbl-team" aria-labelledby="asbl-team-title">
          <h2 id="asbl-team-title">L'équipe Highschool Surgery</h2>
          @for (member of team; track member.artistId) {
            <article class="asbl-team-member">
              <img [src]="member.artist.image" alt="" loading="lazy" width="400" height="400" />
              <div class="asbl-team-copy">
                <h3>
                  <a class="text-link" [routerLink]="['/artistes', member.artist.slug]">
                    {{ member.artist.name }}
                  </a>
                </h3>
                <p class="asbl-team-role">{{ member.role }}</p>
                <hss-markdown-content [content]="member.description" />
              </div>
            </article>
          }
        </section>
      }
      @if (content.email || content.phone || content.externalLinks.length) {
        <section class="page-block asbl-contact" aria-labelledby="asbl-contact-title">
          <h2 id="asbl-contact-title">Contact</h2>
          <div class="asbl-contact-links">
            @if (content.email) {
              <a class="button" [href]="'mailto:' + content.email">{{ content.email }}</a>
            }
            @if (content.phone) {
              <a class="button" [href]="phoneHref">{{ content.phone }}</a>
            }
            @for (link of content.externalLinks; track link.url) {
              <a class="button" [href]="link.url" target="_blank" rel="noopener noreferrer">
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
  protected readonly content = asblContent;
  protected readonly team = resolveAsblTeam(asblContent.team);
  protected readonly phoneHref = contentPhoneHref(asblContent.phone);
}

export function contentPhoneHref(phone: string): string {
  return phone ? `tel:${phone.replace(/[^+\d]/g, '')}` : '';
}
