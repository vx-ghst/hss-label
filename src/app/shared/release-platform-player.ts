import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LanguageService } from '../core/language.service';
import {
  parseAppleMusicLink,
  parseSpotifyLink,
  type MusicPlatform,
} from '../core/release-links.mjs';
import type { Release } from '../core/release.model';
import { EmbedPrivacyNotice } from './embed-privacy-notice';

@Component({
  selector: 'hss-release-platform-player',
  imports: [EmbedPrivacyNotice],
  styles: `
    :host {
      display: block;
    }
    .platforms {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
      gap: 1rem;
    }
    .platform {
      padding: 0.85rem;
      border: 1px solid var(--line);
      background: var(--surface);
    }
    .platform-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.7rem 1rem;
      margin-top: 0.65rem;
    }
    .platforms button {
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }
    .platforms button:hover,
    .platforms button[aria-expanded='true'] {
      background: var(--ink);
      color: var(--bg);
    }
    .platform-actions a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
    }
    .player {
      margin-top: 0.85rem;
    }
    iframe {
      display: block;
      width: 100%;
      border: 1px solid var(--line);
      background: var(--surface);
    }
    .player p {
      margin-top: 0.65rem;
    }
  `,
  template: `
    @if (platforms().length) {
      <div class="platforms" role="group" [attr.aria-label]="copy().musicPlatforms">
        @for (platform of platforms(); track platform.key) {
          @let expanded = selected() === platform.key && !failed();
          @let noticeId = 'embed-privacy-' + platform.key;
          <div class="platform">
            <hss-embed-privacy-notice [provider]="platform.key" [noticeId]="noticeId" />
            <div class="platform-actions">
              <button
                type="button"
                class="button"
                [attr.aria-expanded]="expanded"
                [attr.aria-describedby]="noticeId"
                (click)="choose(platform.key)"
              >
                {{
                  expanded
                    ? copy().closePlayer(platform.label)
                    : copy().activatePlayer(platform.label)
                }}
              </button>
              <a class="text-link" [href]="platform.href" target="_blank" rel="noopener noreferrer"
                >{{ copy().openIn(platform.label) }} <span aria-hidden="true">↗</span></a
              >
            </div>
          </div>
        }
      </div>
      @if (activePlatform(); as platform) {
        <div class="player">
          @if (embedSource(); as source) {
            <iframe
              [src]="source"
              [title]="copy().availableOn(platform.label)"
              [attr.height]="platform.height"
              loading="lazy"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="encrypted-media; clipboard-write; fullscreen; picture-in-picture"
              (error)="failed.set(true)"
            ></iframe>
          }
          <p [attr.role]="failed() ? 'status' : null">{{ copy().playerFallback }}</p>
        </div>
      }
    }
  `,
})
export class ReleasePlatformPlayer {
  readonly release = input.required<Pick<Release, 'spotifyUrl' | 'appleMusicUrl'>>();

  protected readonly copy = inject(LanguageService).copy;
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly platforms = computed(() => {
    const release = this.release();
    const spotify = parseSpotifyLink(release.spotifyUrl);
    const apple = parseAppleMusicLink(release.appleMusicUrl);
    return [
      ...(spotify ? [{ key: 'spotify' as const, label: 'Spotify', ...spotify }] : []),
      ...(apple ? [{ key: 'appleMusic' as const, label: 'Apple Music', ...apple }] : []),
    ];
  });
  protected readonly selected = linkedSignal({
    source: this.platforms,
    computation: (): MusicPlatform | undefined => undefined,
  });
  protected readonly activePlatform = computed(() =>
    this.platforms().find(({ key }) => key === this.selected()),
  );
  protected readonly failed = linkedSignal({
    source: this.activePlatform,
    computation: () => false,
  });
  protected readonly embedSource = computed(() => {
    const platform = this.activePlatform();
    return platform && !this.failed()
      ? this.sanitizer.bypassSecurityTrustResourceUrl(platform.embed)
      : undefined;
  });

  protected choose(platform: MusicPlatform): void {
    this.selected.set(this.selected() === platform && !this.failed() ? undefined : platform);
    this.failed.set(false);
  }
}
