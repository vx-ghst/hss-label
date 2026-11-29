import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import appleMusicEmbeds from '../../../content/settings/apple-music-embeds.json';
import { mediaProviders } from '../core/external-media';
import { LanguageService } from '../core/language.service';
import { PrivacyConsent } from '../core/privacy-consent.service';
import {
  isLocalReleaseMedia,
  parseAppleMusicLink,
  parseSpotifyLink,
  type MusicPlatform,
} from '../core/release-links.mjs';
import type { Release } from '../core/release.model';
import { EmbedPrivacyNotice } from './embed-privacy-notice';
import { MediaViewport } from './media-viewport.directive';

@Component({
  selector: 'hss-release-platform-player',
  imports: [EmbedPrivacyNotice, MediaViewport],
  styleUrl: './release-platform-player.scss',
  template: `
    @let text = copy();
    @if (platforms().length) {
      <ul
        class="platforms"
        [class.align-platforms]="alignPlatformCards()"
        role="list"
        [attr.aria-label]="text.musicPlatforms"
      >
        @for (platform of platforms(); track platform.key) {
          @let allowed = consent.allowsMedia(platform.key);
          @let failed = failures().includes(platform.key);
          @let noticeId = 'embed-privacy-' + release().id + '-' + platform.key;
          <li class="platform music-gallery-card" [attr.data-platform]="platform.key">
            <p class="eyebrow platform-name">{{ platform.label }}</p>
            <div
              class="platform-slot"
              hssMediaViewport
              #viewport="hssMediaViewport"
              [style.minHeight.px]="allowed && !failed ? platform.height : null"
            >
              @if (active() && allowed && viewport.visible() && !failed) {
                <iframe
                  [src]="platform.source"
                  [title]="text.availableOn(platform.label) + ' · ' + release().title"
                  [attr.height]="platform.height"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allow="encrypted-media; clipboard-write; fullscreen; picture-in-picture"
                  (error)="markFailed(platform.key)"
                ></iframe>
              } @else if (!allowed) {
                @if (cover(); as image) {
                  <img [src]="image" alt="" width="56" height="56" loading="lazy" />
                }
                <hss-embed-privacy-notice [provider]="platform.key" [noticeId]="noticeId" />
              }
            </div>
            <div class="platform-caption">
              @if (allowed && failed) {
                <p class="fallback" role="status">
                  {{ text.playerFallback }}
                </p>
              }
              <div class="platform-actions">
                @if (!allowed) {
                  <button
                    type="button"
                    class="button"
                    [attr.aria-describedby]="noticeId"
                    (click)="authorize(platform.key, directLink)"
                  >
                    {{ text.activatePlayer(platform.label) }}
                  </button>
                } @else if (failed) {
                  <button type="button" class="button" (click)="retry(platform.key, directLink)">
                    {{ text.retryPlayer(platform.label) }}
                  </button>
                }
                <a
                  #directLink
                  class="text-link"
                  [href]="platform.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ text.openIn(platform.label) }} <span aria-hidden="true">↗</span></a
                >
              </div>
            </div>
          </li>
        }
      </ul>
    }
  `,
})
export class ReleasePlatformPlayer {
  readonly release =
    input.required<
      Pick<Release, 'id' | 'title' | 'type' | 'image' | 'spotifyUrl' | 'appleMusicUrl'>
    >();
  readonly active = input(true);

  protected readonly copy = inject(LanguageService).copy;
  protected readonly consent = inject(PrivacyConsent);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly cover = computed(() => {
    const image = this.release().image;
    return image && isLocalReleaseMedia(image) ? image : undefined;
  });
  protected readonly platforms = computed(() => {
    const release = this.release();
    const spotify = parseSpotifyLink(release.spotifyUrl, release.type === 'single');
    const apple = parseAppleMusicLink(release.appleMusicUrl, appleMusicEmbeds.tracks);
    return [
      ...(spotify ? [{ key: 'spotify' as const, ...spotify }] : []),
      ...(apple ? [{ key: 'appleMusic' as const, ...apple }] : []),
    ].map((platform) => ({
      ...platform,
      label: mediaProviders[platform.key].name,
      source: this.sanitizer.bypassSecurityTrustResourceUrl(platform.embed),
    }));
  });
  protected readonly failures = linkedSignal({
    source: () => [this.platforms(), this.consent.choice(), this.active()],
    computation: (): MusicPlatform[] => [],
  });
  protected readonly alignPlatformCards = computed(() => {
    const platforms = this.platforms();
    // Limit the extra space below the shorter player when the cards share a row.
    return (
      platforms.length === 2 &&
      Math.abs(platforms[0].height - platforms[1].height) <= 32 &&
      this.failures().length === 0 &&
      platforms.every(({ key }) => this.consent.allowsMedia(key))
    );
  });

  protected authorize(provider: MusicPlatform, directLink: HTMLAnchorElement): void {
    this.consent.allowMedia(provider);
    directLink.focus({ preventScroll: true });
  }

  protected markFailed(provider: MusicPlatform): void {
    this.failures.update((current) => [...current, provider]);
  }

  protected retry(provider: MusicPlatform, directLink: HTMLAnchorElement): void {
    this.failures.update((current) => current.filter((failed) => failed !== provider));
    directLink.focus({ preventScroll: true });
  }
}
