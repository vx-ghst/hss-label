import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../core/language.service';
import { formatDateOnly } from '../core/localized-content';
import { PrivacyConsent } from '../core/privacy-consent.service';
import { parseTooFmUrl } from '../core/release-links.mjs';
import { findPublishedReleaseBySlug, releaseDescription } from '../core/releases';
import { EmbedPrivacyNotice } from '../shared/embed-privacy-notice';
import { MediaViewport } from '../shared/media-viewport.directive';
import { ReleaseArtists } from '../shared/release-artists';
import { ReleasePlatformPlayer } from '../shared/release-platform-player';
import { ReleasePreviewPlayer } from '../shared/release-preview-player';

@Component({
  imports: [
    EmbedPrivacyNotice,
    MediaViewport,
    ReleaseArtists,
    ReleasePlatformPlayer,
    ReleasePreviewPlayer,
    RouterLink,
  ],
  styleUrl: './release.scss',
  template: `
    @let text = copy();
    <article class="page release-page">
      <a class="text-link release-back" routerLink="/" fragment="releases"
        ><span aria-hidden="true">←</span> {{ text.backReleases }}</a
      >
      @if (release(); as entry) {
        <div class="release-intro" [class.with-cover]="entry.image">
          @if (entry.image) {
            <img
              class="release-cover"
              [src]="entry.image"
              [alt]="text.cover(entry.title)"
              width="600"
              height="600"
            />
          }
          <div class="release-copy">
            <p class="eyebrow release-kicker">
              {{ text.releaseAvailability[entry.releaseState] }} ·
              {{ text.releaseType[entry.type] }}
            </p>
            <h1>{{ entry.title }}</h1>
            <hss-release-artists [release]="entry" />
            <p class="release-facts">
              <span
                >{{ text.releaseDate }} ·
                <time [attr.datetime]="entry.date">{{ displayDate(entry.date) }}</time></span
              >
              @if (entry.label) {
                <span>{{ entry.label }}</span>
              }
            </p>
            @if (description(); as about) {
              @if (about.text) {
                <p class="release-description" [attr.lang]="about.lang">{{ about.text }}</p>
              }
            }
          </div>
        </div>
        @if (entry.releaseState === 'upcoming') {
          @if (entry.previews.length) {
            <section class="page-block" aria-labelledby="preview-title">
              <h2 id="preview-title">{{ text.previewHeading }}</h2>
              <hss-release-preview-player [previews]="entry.previews" />
            </section>
          }
          @if (presaveUrl(); as url) {
            <div class="page-block">
              @let allowed = consent.allowsMedia('tooFm');
              @if (entry.embedPresave && !allowed) {
                <hss-embed-privacy-notice provider="tooFm" noticeId="embed-privacy-presave" />
              }
              <div class="release-actions">
                <a
                  #presaveLink
                  class="button"
                  [href]="url"
                  data-presave
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ text.presave }} <span aria-hidden="true">↗</span></a
                >
                @if (entry.embedPresave && !allowed) {
                  <button
                    class="text-link presave-toggle"
                    type="button"
                    aria-describedby="embed-privacy-presave"
                    (click)="authorizePresave(presaveLink)"
                  >
                    {{ text.showPresave }}
                  </button>
                }
              </div>
              @if (allowed && presaveEmbed(); as source) {
                @if (!presaveFailed()) {
                  <div class="presave-slot" hssMediaViewport #viewport="hssMediaViewport">
                    @if (viewport.visible()) {
                      <iframe
                        class="presave-embed"
                        [src]="source"
                        [title]="text.presave + ' · Too.fm · ' + entry.title"
                        referrerpolicy="strict-origin-when-cross-origin"
                        (error)="presaveFailed.set(true)"
                      ></iframe>
                    }
                  </div>
                }
                <p [attr.role]="presaveFailed() ? 'status' : null">{{ text.playerFallback }}</p>
              }
            </div>
          }
        } @else if (listenUrl() || entry.spotifyUrl || entry.appleMusicUrl || entry.links.length) {
          <section class="page-block" aria-labelledby="release-listen-title">
            <h2 id="release-listen-title">{{ text.listenNow }}</h2>
            <hss-release-platform-player [release]="entry" />
            @if (listenUrl() || entry.links.length) {
              <div class="release-actions">
                @if (listenUrl(); as url) {
                  <a class="button" [href]="url" target="_blank" rel="noopener noreferrer"
                    >{{ text.allPlatforms }} <span aria-hidden="true">↗</span></a
                  >
                }
                @for (link of entry.links; track $index) {
                  <a class="text-link" [href]="link.url" target="_blank" rel="noopener noreferrer"
                    >{{ link.label }} <span aria-hidden="true">↗</span></a
                  >
                }
              </div>
            }
          </section>
        }
      } @else {
        <h1>{{ text.releaseNotFound }}</h1>
      }
    </article>
  `,
})
export class ReleasePage {
  readonly slug = input.required<string>();
  private readonly language = inject(LanguageService);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly consent = inject(PrivacyConsent);
  protected readonly copy = this.language.copy;
  protected readonly release = computed(() => findPublishedReleaseBySlug(this.slug()));
  protected readonly description = computed(() => {
    const release = this.release();
    return release ? releaseDescription(release, this.language.language()) : undefined;
  });
  protected readonly presaveUrl = computed(() => parseTooFmUrl(this.release()?.presaveUrl ?? ''));
  protected readonly listenUrl = computed(() => parseTooFmUrl(this.release()?.listenUrl ?? ''));
  protected readonly presaveFailed = linkedSignal({
    source: () => [this.release(), this.consent.allowsMedia('tooFm')],
    computation: () => false,
  });
  protected readonly presaveEmbed = computed(() => {
    const url = this.presaveUrl();
    if (!this.release()?.embedPresave || !url) return undefined;
    const { origin, pathname } = new URL(url);
    return this.sanitizer.bypassSecurityTrustResourceUrl(`${origin}${pathname}`);
  });

  protected displayDate(date: string): string {
    return formatDateOnly(date, this.language.language());
  }

  protected authorizePresave(link: HTMLAnchorElement): void {
    this.consent.allowMedia('tooFm');
    link.focus({ preventScroll: true });
  }
}
