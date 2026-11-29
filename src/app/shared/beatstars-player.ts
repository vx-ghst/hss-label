import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LanguageService } from '../core/language.service';
import { PrivacyConsent } from '../core/privacy-consent.service';
import { type BeatStarsSettings, resolveBeatStarsShop } from '../core/site-settings';
import { EmbedPrivacyNotice } from './embed-privacy-notice';
import { MediaViewport } from './media-viewport.directive';

const FRAME_TIMEOUT_MS = 15_000;
type PlayerState = 'waiting' | 'closed' | 'loading' | 'frame-loaded' | 'failed';

@Component({
  selector: 'hss-beatstars-player',
  imports: [EmbedPrivacyNotice],
  hostDirectives: [MediaViewport],
  styles: `
    :host {
      display: block;
      max-width: 1024px;
      margin-inline: auto;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1.25rem;
      margin-block: 0.9rem 0;
    }
    .actions .button {
      min-height: 44px;
    }
    .actions.expanded {
      position: sticky;
      z-index: 1;
      top: var(--header-height);
      padding-block: 0.5rem;
      background: var(--surface);
    }
    .player-status {
      margin-block-start: 0.75rem;
    }
    iframe {
      display: block;
      box-sizing: border-box;
      width: 100%;
      border: 1px solid var(--line);
      margin-block-start: 1rem;
      background: var(--bg);
    }
  `,
  template: `
    @let text = copy();
    @let player = source();
    @if (player && !allowed()) {
      <hss-embed-privacy-notice provider="beatstars" noticeId="beatstars-privacy" />
    }
    @if (shop().proPage; as proPage) {
      <div class="actions" [class.expanded]="open()">
        @if (player) {
          <button
            type="button"
            class="button"
            aria-controls="beatstars-player"
            [attr.aria-expanded]="open()"
            [attr.aria-describedby]="allowed() ? null : 'beatstars-privacy'"
            [disabled]="!consent.ready()"
            (click)="toggle()"
          >
            @if (open()) {
              {{ text.closeBeatStarsPlayer }}
            } @else if (state() === 'failed') {
              {{ text.retryPlayer('BeatStars') }}
            } @else if (allowed()) {
              {{ text.openBeatStarsPlayer }}
            } @else {
              {{ text.activatePlayer('BeatStars') }}
            }
          </button>
        }
        <a class="button" [href]="proPage" target="_blank" rel="noopener noreferrer">
          {{ text.openBeatStars }} <span aria-hidden="true">↗</span>
        </a>
      </div>
    } @else {
      <p>{{ text.beatStoreUnavailable }}</p>
    }
    @if (player) {
      <div id="beatstars-player">
        @if (state() === 'failed') {
          <p class="player-status" role="status">{{ text.beatStarsPlayerError }}</p>
        } @else if (open()) {
          <iframe
            [src]="player"
            [title]="text.beatStarsPlayerTitle"
            width="100%"
            height="800"
            allow="payment"
            referrerpolicy="strict-origin-when-cross-origin"
            (load)="frameLoaded()"
            (error)="frameFailed()"
          ></iframe>
        }
      </div>
    }
  `,
})
export class BeatStarsPlayer {
  readonly settings = input.required<BeatStarsSettings>();
  protected readonly copy = inject(LanguageService).copy;
  protected readonly consent = inject(PrivacyConsent);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly viewport = inject(MediaViewport);
  protected readonly shop = computed(() => resolveBeatStarsShop(this.settings()));
  protected readonly source = computed(() => {
    const player = this.shop().player;
    return player ? this.sanitizer.bypassSecurityTrustResourceUrl(player) : undefined;
  });
  protected readonly allowed = computed(
    () => this.consent.ready() && this.consent.allowsMedia('beatstars'),
  );
  protected readonly state = linkedSignal({
    source: () => [this.allowed(), this.source()],
    computation: (): PlayerState => 'waiting',
  });
  protected readonly open = computed(
    () => this.state() === 'loading' || this.state() === 'frame-loaded',
  );

  constructor() {
    effect(() => {
      if (
        this.state() === 'waiting' &&
        this.allowed() &&
        this.source() &&
        this.viewport.visible()
      ) {
        this.state.set('loading');
      }
    });
    effect((onCleanup) => {
      if (this.state() !== 'loading') return;
      // The frame's load event ends the timeout but does not verify the external catalogue.
      const timeout = setTimeout(() => this.frameFailed(), FRAME_TIMEOUT_MS);
      onCleanup(() => clearTimeout(timeout));
    });
  }

  protected toggle(): void {
    if (this.open()) {
      this.state.set('closed');
      return;
    }
    if (!this.allowed()) this.consent.allowMedia('beatstars');
    if (this.allowed() && this.source()) this.state.set('loading');
  }

  protected frameLoaded(): void {
    if (this.state() === 'loading') this.state.set('frame-loaded');
  }

  protected frameFailed(): void {
    if (this.open()) this.state.set('failed');
  }
}
