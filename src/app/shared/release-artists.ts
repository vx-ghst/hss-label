import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Release } from '../core/release.model';
import { releaseArtists } from '../core/releases';

@Component({
  selector: 'hss-release-artists',
  imports: [RouterLink],
  styles: ':host { display: block; max-width: 100%; overflow-wrap: anywhere }',
  template: `
    @if (artists().length) {
      <p>
        @for (artist of artists(); track artist.id; let last = $last) {
          <a class="text-link" [routerLink]="['/artistes', artist.slug]">{{ artist.name }}</a>
          @if (!last) {
            <span aria-hidden="true"> · </span>
          }
        }
      </p>
    }
  `,
})
export class ReleaseArtists {
  readonly release = input.required<Release>();
  protected readonly artists = computed(() => releaseArtists(this.release()));
}
