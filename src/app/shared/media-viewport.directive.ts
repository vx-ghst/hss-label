import { afterNextRender, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';

@Directive({ selector: '[hssMediaViewport]', exportAs: 'hssMediaViewport' })
export class MediaViewport {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroy = inject(DestroyRef);
  private readonly intersecting = signal(false);
  readonly visible = this.intersecting.asReadonly();

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      // A slide that touches the track edge can intersect with an area of zero.
      const threshold = 0.01;
      const observer = new IntersectionObserver(
        ([entry]) =>
          this.intersecting.set(entry.isIntersecting && entry.intersectionRatio >= threshold),
        { threshold },
      );
      observer.observe(this.element.nativeElement);
      this.destroy.onDestroy(() => observer.disconnect());
    });
  }
}
