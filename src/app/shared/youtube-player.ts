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
import { EmbedPrivacyNotice } from './embed-privacy-notice';

@Component({
  selector: 'hss-youtube-player',
  host: { class: 'video-media' },
  imports: [EmbedPrivacyNotice],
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
      min-block-size: 44px;
    }
    .video-activation {
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }
  `,
  template: `
    @let text = copy();
    <div class="video-surface" [id]="noticeId() + '-player'">
      @if (embedUrl(); as source) {
        <iframe
          class="video-frame"
          [src]="source"
          [title]="text.videoTitle(title())"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowfullscreen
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
        @if (validatedYoutubeId()) {
          <hss-embed-privacy-notice provider="youtube" [noticeId]="noticeId()" />
        }
        <div class="video-actions">
          @if (validatedYoutubeId()) {
            <button
              class="button video-activation"
              type="button"
              (click)="togglePlayer()"
              [attr.aria-expanded]="playing()"
              [attr.aria-describedby]="noticeId()"
              [attr.aria-controls]="noticeId() + '-player'"
            >
              {{ playing() ? text.closePlayer('YouTube') : text.playVideo }}
            </button>
          }
          <a class="text-link" [href]="url" target="_blank" rel="noopener noreferrer"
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

  protected readonly playing = linkedSignal({
    source: () => [this.contentKey(), this.validatedYoutubeId(), this.active()],
    computation: () => false,
  });
  protected readonly embedUrl = computed(() => {
    const youtubeId = this.validatedYoutubeId();
    if (!youtubeId || !this.playing() || !this.active()) return undefined;

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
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

  protected togglePlayer(): void {
    if (this.active() && this.validatedYoutubeId()) this.playing.update((value) => !value);
  }
}
