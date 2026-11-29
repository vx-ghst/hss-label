import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../core/language.service';
import { formatDateOnly } from '../core/localized-content';
import { parseTooFmUrl } from '../core/release-links.mjs';
import type { Release } from '../core/release.model';
import { CarouselDirective } from './carousel.directive';
import { ReleaseArtists } from './release-artists';
import { ReleasePlatformPlayer } from './release-platform-player';

@Component({
  selector: 'hss-release-gallery',
  imports: [CarouselDirective, ReleaseArtists, ReleasePlatformPlayer, RouterLink],
  templateUrl: './release-gallery.html',
  styleUrl: './release-gallery.scss',
})
export class ReleaseGallery {
  readonly releases = input.required<readonly Release[]>();
  private readonly language = inject(LanguageService);
  protected readonly copy = this.language.copy;
  protected readonly tooFmUrl = parseTooFmUrl;

  protected formatDateOnly(value: string): string {
    return formatDateOnly(value, this.language.language());
  }
}
