import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../core/language.service';
import type { LocalizedArtistPhoto } from '../core/localized-content';
import { CarouselDirective } from './carousel.directive';

@Component({
  selector: 'hss-artist-gallery',
  imports: [CarouselDirective],
  templateUrl: './artist-gallery.html',
  styleUrl: './artist-gallery.scss',
})
export class ArtistGallery {
  readonly photos = input.required<readonly LocalizedArtistPhoto[]>();
  protected readonly copy = inject(LanguageService).copy;
  protected readonly viewerIndex = signal<number | null>(null);
  protected readonly viewerPhoto = computed(() => {
    const index = this.viewerIndex();
    return index === null ? undefined : this.photos()[index];
  });
  private readonly viewer = viewChild<ElementRef<HTMLDialogElement>>('viewer');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private opener: HTMLButtonElement | undefined;
  private touchOrigin: { x: number; y: number } | undefined;

  constructor() {
    effect(() => {
      // A different artist can reuse the current route and component.
      this.photos();
      const viewer = this.viewer()?.nativeElement;
      if (viewer?.open) viewer.close();
    });
  }

  protected openPhoto(index: number, button: HTMLButtonElement): void {
    const viewer = this.viewer()?.nativeElement;
    if (!viewer || viewer.open) return;

    this.opener = button;
    this.viewerIndex.set(index);
    viewer.showModal();
    this.closeButton()?.nativeElement.focus({ preventScroll: true });
  }

  protected closeViewer(): void {
    this.viewer()?.nativeElement.close();
  }

  protected cancelViewer(event: Event): void {
    event.preventDefault();
    this.closeViewer();
  }

  protected restoreFocus(): void {
    this.viewerIndex.set(null);
    this.clearTouch();
    if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
    this.opener = undefined;
  }

  protected stepViewer(offset: number): void {
    const index = this.viewerIndex();
    if (index !== null) {
      this.viewerIndex.set(Math.max(0, Math.min(index + offset, this.photos().length - 1)));
    }
  }

  protected handleViewerKeys(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!offset) return;
    event.preventDefault();
    this.stepViewer(offset);
  }

  protected startTouch(event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    this.touchOrigin = touch ? { x: touch.clientX, y: touch.clientY } : undefined;
  }

  protected endTouch(event: TouchEvent): void {
    const origin = this.touchOrigin;
    this.clearTouch();
    const touch = event.touches.length === 0 ? event.changedTouches[0] : undefined;
    if (!origin || !touch) return;
    const x = touch.clientX - origin.x;
    const y = touch.clientY - origin.y;
    if (Math.abs(x) >= 45 && Math.abs(x) > Math.abs(y)) this.stepViewer(x < 0 ? 1 : -1);
  }

  protected clearTouch(): void {
    this.touchOrigin = undefined;
  }
}
