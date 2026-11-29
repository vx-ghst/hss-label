import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { artistName, featuredArtists, findPublishedArtistById } from '../core/artists';
import { sections as sectionCatalog, SectionId, site } from '../core/content';
import { LanguageService } from '../core/language.service';
import { formatDateOnly, localizeArtist, localizeVideo } from '../core/localized-content';
import { featuredReleases } from '../core/releases';
import { SectionVisibilityService } from '../core/section-visibility';
import { ShowsService } from '../core/shows';
import { siteSettings } from '../core/site-settings';
import { featuredVideos } from '../core/videos';
import { BeatStarsPlayer } from '../shared/beatstars-player';
import { CarouselDirective } from '../shared/carousel.directive';
import { ReleaseGallery } from '../shared/release-gallery';
import { ShowCard } from '../shared/show-card';
import { YoutubePlayer } from '../shared/youtube-player';

@Component({
  selector: 'hss-home',
  imports: [
    BeatStarsPlayer,
    CarouselDirective,
    ReleaseGallery,
    RouterLink,
    ShowCard,
    YoutubePlayer,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly languages = inject(LanguageService);
  private readonly sectionVisibility = inject(SectionVisibilityService);
  protected readonly copy = this.languages.copy;
  protected readonly releases = featuredReleases;
  protected readonly videos = computed(() =>
    featuredVideos.map((video) => localizeVideo(video, this.languages.language())),
  );
  protected readonly artists = computed(() =>
    featuredArtists.map((artist) => localizeArtist(artist, this.languages.language())),
  );
  protected readonly site = site;
  protected readonly beatStars = siteSettings.beatStars;
  protected readonly city = computed(() => this.sectionVisibility.settings().site.city);
  protected readonly artistName = artistName;
  protected readonly artistById = findPublishedArtistById;
  protected readonly activeSection = signal<SectionId>('home');
  protected readonly shows = inject(ShowsService).upcomingShows;
  protected readonly sections = this.sectionVisibility.visibleSections;
  protected readonly visibleSectionIds = computed(
    () => new Set(this.sections().map((section) => section.id)),
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroy = inject(DestroyRef);

  constructor() {
    effect(() => {
      const visibleSections = this.sections();
      const activeSection = this.activeSection();
      if (visibleSections.some((section) => section.id === activeSection)) return;

      const activeIndex = sectionCatalog.findIndex((section) => section.id === activeSection);
      const previous = visibleSections
        .filter(
          (section) =>
            sectionCatalog.findIndex((candidate) => candidate.id === section.id) < activeIndex,
        )
        .at(-1);
      const next = visibleSections.find(
        (section) =>
          sectionCatalog.findIndex((candidate) => candidate.id === section.id) > activeIndex,
      );
      this.activeSection.set(previous?.id ?? next?.id ?? 'home');
    });

    afterNextRender(() => {
      // Use pixels because percentage root margins are relative to viewport width.
      let observer: IntersectionObserver;
      const observePanels = () => {
        observer?.disconnect();
        const panels = Array.from(
          this.host.nativeElement.querySelectorAll<HTMLElement>('section[data-section]'),
        );
        const height = window.innerHeight;
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) this.activeSection.set(entry.target.id as SectionId);
            }
          },
          { rootMargin: `-${Math.floor(height * 0.38)}px 0px -${Math.floor(height * 0.58)}px 0px` },
        );
        panels.forEach((panel) => observer.observe(panel));
      };
      observePanels();
      const mutationObserver = new MutationObserver(observePanels);
      mutationObserver.observe(this.host.nativeElement, { childList: true });
      window.addEventListener('resize', observePanels);
      this.destroy.onDestroy(() => {
        observer.disconnect();
        mutationObserver.disconnect();
        window.removeEventListener('resize', observePanels);
      });
    });
  }

  protected adjacent(direction: number): SectionId | undefined {
    return this.sectionAdjacentTo(this.activeSection(), direction);
  }

  protected sectionAdjacentTo(sectionId: SectionId, direction: number): SectionId | undefined {
    const visibleSections = this.sections();
    const current = visibleSections.findIndex((section) => section.id === sectionId);
    return visibleSections[current + direction]?.id;
  }

  protected formatDateOnly(value: string): string {
    return formatDateOnly(value, this.languages.language());
  }
}
