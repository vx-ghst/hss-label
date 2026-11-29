import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LanguageService } from '../core/language.service';

@Component({
  selector: 'hss-youtube-player',
  host: { class: 'video-media' },
  styles: `
    :host {
      display: block;
      width: 100%;
      min-width: 0;
      aspect-ratio: 16 / 9;
      align-self: center;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 50% 110%, #252525, transparent 72%),
        repeating-linear-gradient(135deg, #111 0 14px, #181818 14px 15px);
    }
    .video-preview {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      color: var(--ink);
      background: transparent;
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
      width: clamp(3.25rem, 6.5vw, 4.75rem);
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
    .video-preview:focus-visible {
      outline-offset: -4px;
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
        [title]="copy().videoTitle(title())"
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    } @else if (validatedYoutubeId()) {
      <button
        class="video-preview"
        type="button"
        (click)="play()"
        [attr.aria-label]="copy().playVideo(title())"
      >
        @if (showThumbnail()) {
          <img
            #poster
            [src]="thumbnail()"
            alt=""
            loading="lazy"
            width="1280"
            height="720"
            (error)="hideThumbnail()"
          />
        }
        <span class="video-play" aria-hidden="true">▶</span>
      </button>
    } @else if (showThumbnail()) {
      <img
        #poster
        class="video-thumbnail"
        [src]="thumbnail()"
        [alt]="copy().videoThumbnail(title())"
        loading="lazy"
        width="1280"
        height="720"
        (error)="hideThumbnail()"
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
  protected readonly copy = inject(LanguageService).copy;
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
    effect(() => {
      if (!this.active()) this.playing.set(false);
    });
  }

  protected hideThumbnail(): void {
    this.failedThumbnail.set(this.thumbnail());
  }

  protected play(): void {
    this.playing.set(true);
  }
}
