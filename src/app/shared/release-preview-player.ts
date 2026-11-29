import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { LanguageService } from '../core/language.service';
import type { ReleasePreview } from '../core/release.model';

@Component({
  selector: 'hss-release-preview-player',
  styles: `
    :host {
      display: block;
    }
    .preview {
      padding: clamp(0.85rem, 3vw, 1.4rem);
      border: 1px solid var(--line);
      background: var(--surface);
    }
    select {
      width: 100%;
      max-width: 26rem;
      min-height: 44px;
      margin-bottom: 0.9rem;
      padding: 0.4rem;
      color: var(--ink);
      background: var(--bg);
      border: 1px solid var(--line);
      font: inherit;
    }
    .controls {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.75rem;
      align-items: center;
    }
    button {
      min-width: 46px;
      justify-content: center;
      background: var(--ink);
      color: var(--bg);
      cursor: pointer;
    }
    .timeline {
      min-width: 0;
    }
    input {
      display: block;
      width: 100%;
      margin: 0;
      accent-color: var(--ink);
      min-height: 26px;
    }
    .clock {
      display: flex;
      justify-content: space-between;
      gap: 0.3rem;
      color: var(--muted);
      font:
        0.75rem / 1.4 ui-monospace,
        monospace;
    }
    .error {
      margin-top: 0.45rem;
    }
  `,
  template: `
    @if (selectedPreview(); as preview) {
      <div class="preview">
        <audio
          #media
          [src]="preview.file"
          preload="none"
          (emptied)="resetTimeline()"
          (durationchange)="updateTimeline(media)"
          (timeupdate)="updateTimeline(media)"
          (play)="playing.set(true)"
          (pause)="playing.set(false)"
          (ended)="playing.set(false)"
          (error)="markUnavailable()"
        ></audio>
        @if (previews().length > 1) {
          <select
            #tracks
            [attr.aria-label]="copy().choosePreview"
            [value]="selectedIndex()"
            (change)="selectPreview(media, tracks.selectedIndex)"
          >
            @for (track of previews(); track $index) {
              <option [value]="$index">{{ track.title || copy().previewName($index + 1) }}</option>
            }
          </select>
        } @else if (preview.title) {
          <p>{{ preview.title }}</p>
        }
        <div class="controls">
          <button
            type="button"
            class="button"
            (click)="togglePlayback(media)"
            [attr.aria-label]="playing() ? copy().pausePreview : copy().playPreview"
          >
            <span aria-hidden="true">{{ playing() ? 'Ⅱ' : '▶' }}</span>
          </button>
          <div class="timeline">
            <input
              #seek
              type="range"
              min="0"
              [max]="duration() || 1"
              step="0.1"
              [value]="position()"
              [disabled]="!duration()"
              [attr.aria-label]="copy().previewPosition"
              [attr.aria-valuetext]="formatTime(position())"
              (input)="media.currentTime = seek.valueAsNumber"
            />
            <div class="clock" aria-hidden="true">
              <span>{{ formatTime(position()) }}</span
              ><span>{{ duration() ? formatTime(duration()) : '–:––' }}</span>
            </div>
          </div>
        </div>
        @if (unavailable()) {
          <p class="error" role="status">{{ copy().previewError }}</p>
        }
      </div>
    }
  `,
})
export class ReleasePreviewPlayer {
  readonly previews = input.required<readonly ReleasePreview[]>();

  protected readonly copy = inject(LanguageService).copy;
  protected readonly selectedIndex = linkedSignal({ source: this.previews, computation: () => 0 });
  protected readonly selectedPreview = computed(() => this.previews()[this.selectedIndex()]);
  protected readonly playing = signal(false);
  protected readonly position = signal(0);
  protected readonly duration = signal(0);
  protected readonly unavailable = signal(false);

  protected togglePlayback(media: HTMLAudioElement): void {
    if (!media.paused) {
      media.pause();
      return;
    }
    if (media.error) media.load();
    this.unavailable.set(false);
    void media.play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) this.markUnavailable();
    });
  }

  protected selectPreview(media: HTMLAudioElement, index: number): void {
    media.pause();
    this.resetTimeline();
    this.unavailable.set(false);
    this.selectedIndex.set(index);
  }

  protected updateTimeline(media: HTMLAudioElement): void {
    this.position.set(media.currentTime);
    this.duration.set(Number.isFinite(media.duration) ? media.duration : 0);
  }

  protected resetTimeline(): void {
    this.playing.set(false);
    this.position.set(0);
    this.duration.set(0);
  }

  protected markUnavailable(): void {
    this.resetTimeline();
    this.unavailable.set(true);
  }

  protected formatTime(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  }
}
