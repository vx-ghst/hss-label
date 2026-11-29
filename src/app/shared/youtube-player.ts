import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LanguageService } from '../core/language.service';
import { PrivacyConsent } from '../core/privacy-consent.service';
import { EmbedPrivacyNotice } from './embed-privacy-notice';
import { MediaViewport } from './media-viewport.directive';

@Component({
  selector: 'hss-youtube-player',
  host: { class: 'video-media' },
  imports: [EmbedPrivacyNotice, MediaViewport],
  styles: `
    :host {
      display: block;
      width: 100%;
      min-width: 0;
      align-self: center;
    }
    .video-surface {
      position: relative;
      aspect-ratio: 16 / 9;
      min-block-size: 200px;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 50% 110%, #252525, transparent 72%),
        repeating-linear-gradient(135deg, #111 0 14px, #181818 14px 15px);
    }
    .video-thumbnail,
    .video-frame {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }
    .video-thumbnail {
      object-fit: cover;
    }
    .video-controls {
      padding: 0.85rem;
    }
    .video-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.55rem 1rem;
      margin-block-start: 0.65rem;
    }
    .video-actions a {
      display: inline-flex;
      align-items: center;
      gap: 0.3em;
      min-block-size: 44px;
      font-size: 0.875rem;
      text-underline-offset: 0.2em;
    }
    .video-activation {
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }
  `,
  template: `
    @let text = copy();
    @let allowed = consent.allowsMedia('youtube');
    @let source = embedUrl();
    <div class="video-surface" hssMediaViewport #viewport="hssMediaViewport">
      @if (source && active() && allowed && viewport.visible() && !failed()) {
        <iframe
          class="video-frame"
          [src]="source"
          [title]="text.videoTitle(title())"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture"
          allowfullscreen
          (error)="failed.set(true)"
        ></iframe>
      } @else if (showThumbnail()) {
        <img
          #poster
          class="video-thumbnail"
          [src]="thumbnail()"
          [alt]="text.videoThumbnail(title())"
          loading="lazy"
          width="1280"
          height="720"
          (error)="hideThumbnail()"
        />
      }
    </div>
    @if (watchUrl(); as url) {
      <div class="video-controls">
        @if (validatedYoutubeId() && !allowed) {
          <hss-embed-privacy-notice provider="youtube" [noticeId]="noticeId()" />
        } @else if (failed()) {
          <p role="status">{{ text.playerFallback }}</p>
        }
        <div class="video-actions">
          @if (validatedYoutubeId() && !allowed) {
            <button
              class="button video-activation"
              type="button"
              (click)="authorize(directLink)"
              [attr.aria-describedby]="noticeId()"
            >
              {{ text.activatePlayer('YouTube') }}
            </button>
          }
          <a #directLink class="text-link" [href]="url" target="_blank" rel="noopener noreferrer"
            >{{ text.openIn('YouTube') }} <span aria-hidden="true">↗</span></a
          >
        </div>
      </div>
    }
  `,
})
export class YoutubePlayer {
  readonly youtubeId = input<string | undefined>();
  readonly youtubeUrl = input<string | undefined>();
  readonly contentKey = input.required<string>();
  readonly thumbnail = input.required<string>();
  readonly title = input.required<string>();
  readonly active = input(true);

  protected readonly copy = inject(LanguageService).copy;
  protected readonly consent = inject(PrivacyConsent);
  protected readonly noticeId = computed(() => `embed-privacy-youtube-${this.contentKey()}`);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly poster = viewChild<ElementRef<HTMLImageElement>>('poster');
  private readonly failedThumbnail = signal<string | undefined>(undefined);
  protected readonly showThumbnail = computed(
    () => this.thumbnail().startsWith('/media/') && this.failedThumbnail() !== this.thumbnail(),
  );

  protected readonly validatedYoutubeId = computed(() => {
    const youtubeId = this.youtubeId();
    return youtubeId && /^[A-Za-z0-9_-]{11}$/.test(youtubeId) ? youtubeId : undefined;
  });

  protected readonly watchUrl = computed(() => {
    const id = this.validatedYoutubeId();
    return this.youtubeUrl() || (id ? `https://www.youtube.com/watch?v=${id}` : undefined);
  });

  protected readonly failed = linkedSignal({
    source: () => [this.validatedYoutubeId(), this.active(), this.consent.allowsMedia('youtube')],
    computation: () => false,
  });
  protected readonly embedUrl = computed(() => {
    const youtubeId = this.validatedYoutubeId();
    if (!youtubeId) return undefined;

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=0&rel=0`,
    );
  });

  constructor() {
    afterNextRender(() => {
      const poster = this.poster()?.nativeElement;
      if (poster?.complete && !poster.naturalWidth) this.hideThumbnail();
    });
  }

  protected hideThumbnail(): void {
    this.failedThumbnail.set(this.thumbnail());
  }

  protected authorize(directLink: HTMLAnchorElement): void {
    this.consent.allowMedia('youtube');
    directLink.focus({ preventScroll: true });
  }
}
