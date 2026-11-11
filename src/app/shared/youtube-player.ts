import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'hss-youtube-player',
  host: { class: 'video-media' },
  styles: `
    :host {
      display: block;
      min-width: 0;
      min-height: 16rem;
      max-height: 53svh;
      aspect-ratio: 16 / 9;
      background: #080808;
    }
    .video-preview {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      color: var(--ink);
      background: #080808;
      cursor: pointer;
    }
    .video-preview img,
    .video-thumbnail,
    .video-frame {
      width: 100%;
      height: 100%;
      border: 0;
    }
    .video-preview img,
    .video-thumbnail {
      object-fit: cover;
      aspect-ratio: 16 / 9;
    }
    .video-frame {
      display: block;
    }
    .video-play {
      position: absolute;
      top: 50%;
      left: 50%;
      display: grid;
      place-items: center;
      width: clamp(3.5rem, 8vw, 5.5rem);
      aspect-ratio: 1;
      border: 1px solid currentColor;
      border-radius: 50%;
      background: rgb(8 8 8 / 78%);
      translate: -50% -50%;
      transition: background 160ms ease;
    }
    .video-preview:hover .video-play {
      color: var(--bg);
      background: var(--ink);
    }
    @media (max-width: 760px) {
      :host {
        min-height: 0;
        max-height: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .video-play {
        transition: none;
      }
    }
  `,
  template: `
    @if (playing() && active() && embedUrl(); as source) {
      <iframe
        class="video-frame"
        [src]="source"
        [title]="'Vidéo YouTube : ' + title()"
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    } @else if (validatedYoutubeId()) {
      <button class="video-preview" type="button" (click)="play()" [attr.aria-label]="playLabel()">
        <img [src]="thumbnail()" alt="" loading="lazy" width="1280" height="720" />
        <span class="video-play" aria-hidden="true">▶</span>
      </button>
    } @else {
      <img
        class="video-thumbnail"
        [src]="thumbnail()"
        [alt]="'Miniature de ' + title()"
        loading="lazy"
        width="1280"
        height="720"
      />
    }
  `,
})
export class YoutubePlayer {
  readonly youtubeId = input<string | undefined>();
  readonly thumbnail = input.required<string>();
  readonly title = input.required<string>();
  readonly active = input(true);

  protected readonly playing = signal(false);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly playLabel = computed(() => `Lire ${this.title()} sur YouTube`);
  protected readonly validatedYoutubeId = computed(() => {
    const youtubeId = this.youtubeId();
    return youtubeId && /^[A-Za-z0-9_-]{11}$/.test(youtubeId) ? youtubeId : undefined;
  });
  protected readonly embedUrl = computed(() => {
    const youtubeId = this.validatedYoutubeId();
    if (!youtubeId || !this.playing() || !this.active()) return undefined;

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
    );
  });

  constructor() {
    effect(() => {
      if (!this.active()) this.playing.set(false);
    });
  }

  protected play(): void {
    this.playing.set(true);
  }
}
