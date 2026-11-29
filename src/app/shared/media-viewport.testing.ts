export class VisibleMediaObserver {
  private readonly elements = new Set<Element>();
  private static readonly observers = new Map<Element, VisibleMediaObserver>();

  constructor(private readonly callback: IntersectionObserverCallback) {}

  observe(element: Element): void {
    if (!element.matches('.platform-slot, .video-surface, .presave-slot')) return;
    this.elements.add(element);
    VisibleMediaObserver.observers.set(element, this);
    VisibleMediaObserver.setVisible(element, true);
  }

  disconnect(): void {
    for (const element of this.elements) VisibleMediaObserver.observers.delete(element);
  }

  static setVisible(element: Element, isIntersecting: boolean): void {
    const observer = this.observers.get(element);
    if (!observer) throw new Error('Le cadre doit être observé avant de simuler sa visibilité');
    observer.callback(
      [
        {
          target: element,
          isIntersecting,
          intersectionRatio: Number(isIntersecting),
        } as IntersectionObserverEntry,
      ],
      observer as unknown as IntersectionObserver,
    );
  }
}
