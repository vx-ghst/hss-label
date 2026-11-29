import { Component, computed, inject, input } from '@angular/core';
import type { ArtistLink } from '../core/artist.model';
import { LanguageService } from '../core/language.service';

export function validExternalArtistLinks(links: readonly ArtistLink[]): readonly ArtistLink[] {
  return links.flatMap((link) => {
    const label = link.label.trim();
    const url = link.url.trim();

    if (!label || !url) {
      return [];
    }

    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        return [];
      }

      return [{ label, url }];
    } catch {
      return [];
    }
  });
}

@Component({
  selector: 'hss-artist-links',
  template: `
    @if (linksToDisplay().length) {
      <nav class="artist-links" [attr.aria-label]="ariaLabel()">
        <ul>
          @for (link of linksToDisplay(); track link.url) {
            <li>
              <a class="button" [href]="link.url" target="_blank" rel="noopener noreferrer">
                {{ link.label }} <span aria-hidden="true">↗</span>
              </a>
            </li>
          }
        </ul>
      </nav>
    }
  `,
})
export class ArtistLinks {
  readonly links = input<readonly ArtistLink[]>([]);
  readonly artistName = input('');
  private readonly copy = inject(LanguageService).copy;

  protected readonly linksToDisplay = computed(() => validExternalArtistLinks(this.links()));
  protected readonly ariaLabel = computed(() => {
    const name = this.artistName().trim();
    return name ? this.copy().artistLinksFor(name) : this.copy().artistLinks;
  });
}
