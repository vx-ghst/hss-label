import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import type { PageKey } from './app.routes';
import { findPublishedArtistBySlug } from './core/artists';
import { site } from './core/content';
import { LanguageService } from './core/language.service';
import { resolveMerchMenuItem, SectionVisibilityService } from './core/section-visibility';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly sectionVisibility = inject(SectionVisibilityService);
  private readonly router = inject(Router);
  private readonly pageTitle = inject(Title);
  protected readonly languages = inject(LanguageService);
  protected readonly copy = this.languages.copy;
  protected readonly site = site;
  protected readonly sections = this.sectionVisibility.menuSections;
  protected readonly secondaryMenu = computed(
    () => this.sectionVisibility.settings().secondaryMenu,
  );
  protected readonly merch = computed(() =>
    resolveMerchMenuItem(this.sectionVisibility.settings().merch),
  );
  protected readonly menuOpen = signal(false);
  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  private readonly viewport = inject(ViewportScroller);

  constructor() {
    effect(() => {
      const copy = this.copy();
      if (!this.router.lastSuccessfulNavigation()) return;

      const route = this.router.routerState.snapshot.root.firstChild;
      const page = route?.data['page'] as PageKey | undefined;
      if (page === 'artist') {
        const artist = findPublishedArtistBySlug(route?.paramMap.get('slug') ?? '');
        this.pageTitle.setTitle(artist?.name ?? copy.artistNotFound);
      } else {
        this.pageTitle.setTitle(!page || page === 'home' ? site.name : `${copy[page]} · HSS`);
      }
    });

    afterNextRender(() => {
      this.viewport.setOffset(() => [0, this.header().nativeElement.offsetHeight]);
    });
  }
}
