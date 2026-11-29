import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findPublishedArtistById } from '../core/artists';
import { LanguageService } from '../core/language.service';
import { localizeText } from '../core/localized-content';
import type { Show } from '../core/show.model';

const dateFormats = {
  fr: new Intl.DateTimeFormat('fr-BE', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }),
  en: new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }),
};

@Component({
  selector: 'hss-show-card',
  imports: [RouterLink],
  template: `
    @let event = show();
    @let name = title();
    @let text = copy();
    <article class="show">
      <time [attr.datetime]="event.startsAt">{{ startTime() }}</time>
      <div>
        <h3 [attr.lang]="name.lang">{{ name.text }}</h3>
        <p>{{ location() }}</p>
        @if (artists().length) {
          <ul [attr.aria-label]="text.artists" role="list">
            @for (artist of artists(); track artist.id) {
              <li>
                <a class="text-link" [routerLink]="['/artistes', artist.slug]">{{ artist.name }}</a>
              </li>
            }
          </ul>
        }
      </div>
      <div>
        <p>{{ text.showStatus[event.eventStatus] }}</p>
        @if (event.ticketUrl) {
          <a class="text-link" [href]="event.ticketUrl">{{ text.showTickets }}</a>
        }
      </div>
    </article>
  `,
  styles: `
    .show {
      display: grid;
      gap: 0.45rem;
      align-items: start;
      padding-block: 1.2rem;
      border-top: 1px solid var(--line);
      overflow-wrap: anywhere;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1rem;
      margin: 0.45rem 0 0;
      padding: 0;
      list-style: none;
    }
    @media (min-width: 700px) {
      .show {
        grid-template-columns: minmax(9rem, 1fr) minmax(0, 2fr) auto;
        gap: 1rem;
      }
    }
  `,
})
export class ShowCard {
  readonly show = input.required<Show>();
  readonly showArtists = input(false);
  private readonly languages = inject(LanguageService);
  protected readonly copy = this.languages.copy;
  protected readonly title = computed(() => {
    const show = this.show();
    const language = this.languages.language();
    return localizeText(show.title, show.translations[language]?.title, language);
  });
  protected readonly location = computed(() => {
    const { venue, city, country } = this.show();
    const locality = `${city}, ${country}`;
    return venue ? `${venue} · ${locality}` : locality;
  });
  protected readonly startTime = computed(() => {
    const start = this.show().startsAt;
    // Format the CMS wall time independently of the server or visitor's time zone.
    const wallTime = new Date(`${start.slice(0, 16)}Z`);
    const offset = start.endsWith('Z') ? '' : start.slice(-6);
    return `${dateFormats[this.languages.language()].format(wallTime)} (UTC${offset})`;
  });
  protected readonly artists = computed(() =>
    this.showArtists()
      ? this.show()
          .artistIds.map((id) => findPublishedArtistById(id))
          .filter((artist) => !!artist)
      : [],
  );
}
