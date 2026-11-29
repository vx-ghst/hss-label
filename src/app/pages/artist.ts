import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findPublishedArtistBySlug } from '../core/artists';
import { LanguageService } from '../core/language.service';
import {
  formatDateOnly,
  localizeArtist,
  localizeArtistGallery,
  localizeVideo,
} from '../core/localized-content';
import { showsReady } from '../core/publication';
import { releasesForArtist } from '../core/releases';
import { ShowsService } from '../core/shows';
import { videosForArtist } from '../core/videos';
import { ArtistLinks } from '../shared/artist-links';
import { ArtistGallery } from '../shared/artist-gallery';
import { CarouselDirective } from '../shared/carousel.directive';
import { MarkdownContent } from '../shared/markdown-content';
import { YoutubePlayer } from '../shared/youtube-player';

@Component({
  imports: [
    ArtistGallery,
    ArtistLinks,
    CarouselDirective,
    MarkdownContent,
    RouterLink,
    YoutubePlayer,
  ],
  template: `
    @let text = copy();
    @let videoList = relatedVideos();
    @if (artist(); as profile) {
      <article class="page">
        <a class="text-link" routerLink="/" fragment="artists"
          ><span aria-hidden="true">←</span> {{ text.backArtists }}</a
        >
        <h1>{{ profile.name }}</h1>
        <div class="profile-intro">
          <figure class="profile-portrait">
            <img
              class="profile-image"
              [src]="profile.image"
              [alt]="text.portrait(profile.name)"
              width="1000"
              height="720"
            />
          </figure>
          <div class="profile-copy">
            <hss-markdown-content
              [content]="profile.biography.text"
              [attr.lang]="profile.biography.lang"
            />
            <hss-artist-links [links]="profile.links" [artistName]="profile.name" />
          </div>
        </div>
        @if (gallery().length) {
          <hss-artist-gallery [photos]="gallery()" />
        }
        @if (relatedReleases().length) {
          <section class="page-block">
            <h2>{{ text.releases }}</h2>
            <ul>
              @for (release of relatedReleases(); track release.id) {
                <li>
                  <a class="text-link" [routerLink]="['/releases', release.slug]">{{
                    release.title
                  }}</a>
                </li>
              }
            </ul>
          </section>
        }
        @if (videoList.length) {
          <section class="page-block artist-video-block" aria-labelledby="artist-videos-title">
            <h2 id="artist-videos-title">{{ text.videos }}</h2>
            <div
              class="profile-video-track"
              [hssCarousel]="videoList.length"
              #videoCarousel="hssCarousel"
              tabindex="0"
              role="region"
              [attr.aria-roledescription]="text.carousel"
              [attr.aria-label]="text.artistVideos + '. ' + text.carouselInstructions"
            >
              @for (video of videoList; track video.id; let index = $index) {
                <article
                  class="profile-video-slide video-card"
                  [attr.inert]="videoCarousel.activeIndex() === index ? null : ''"
                  [attr.aria-hidden]="videoCarousel.activeIndex() === index ? null : 'true'"
                  [attr.aria-label]="text.videoPosition(index + 1, videoList.length)"
                >
                  <hss-youtube-player
                    [youtubeId]="video.youtubeId"
                    [thumbnail]="video.thumbnail"
                    [title]="video.title"
                    [active]="videoCarousel.activeIndex() === index"
                  />
                  <div class="video-copy">
                    <h3>
                      @if (video.youtubeUrl) {
                        <a [href]="video.youtubeUrl" target="_blank" rel="noopener noreferrer">{{
                          video.title
                        }}</a>
                      } @else {
                        {{ video.title }}
                      }
                    </h3>
                    <time [attr.datetime]="video.date">{{ formatDateOnly(video.date) }}</time>
                    @if (video.description.text) {
                      <p class="video-description" [attr.lang]="video.description.lang">
                        {{ video.description.text }}
                      </p>
                    }
                  </div>
                </article>
              }
            </div>
            @if (videoCarousel.hasMultipleItems()) {
              <div class="profile-video-nav" role="group" [attr.aria-label]="text.videoNavigation">
                <button
                  type="button"
                  [attr.aria-label]="text.previousVideo"
                  [disabled]="videoCarousel.activeIndex() === 0"
                  (click)="videoCarousel.select(videoCarousel.activeIndex() - 1)"
                >
                  ←
                </button>
                @for (video of videoList; track video.id; let index = $index) {
                  <button
                    class="profile-video-dot"
                    type="button"
                    [attr.aria-label]="text.showSlide(video.title)"
                    [attr.aria-current]="videoCarousel.activeIndex() === index ? 'true' : null"
                    (click)="videoCarousel.select(index)"
                  >
                    <span></span>
                  </button>
                }
                <button
                  type="button"
                  [attr.aria-label]="text.nextVideo"
                  [disabled]="videoCarousel.activeIndex() === videoList.length - 1"
                  (click)="videoCarousel.select(videoCarousel.activeIndex() + 1)"
                >
                  →
                </button>
                <span class="sr-only" aria-live="polite">{{
                  videoList[videoCarousel.activeIndex()].title
                }}</span>
              </div>
            }
          </section>
        }
        @if (relatedShows().length) {
          <section class="page-block">
            <h2>{{ text.shows }}</h2>
            <ul>
              @for (show of relatedShows(); track show.title) {
                <li>
                  <time [attr.datetime]="show.startsAt">{{
                    formatDateOnly(show.startsAt.slice(0, 10))
                  }}</time>
                  · {{ show.title }} · {{ show.city }}
                </li>
              }
            </ul>
          </section>
        }
      </article>
    } @else {
      <div class="page">
        <h1>{{ text.artistNotFound }}</h1>
        <a routerLink="/" fragment="artists">{{ text.backArtists }}</a>
      </div>
    }
  `,
})
export class ArtistPage {
  readonly slug = input.required<string>();
  private readonly languages = inject(LanguageService);
  private readonly shows = showsReady ? inject(ShowsService).upcomingShows : () => [];
  private readonly profile = computed(() => findPublishedArtistBySlug(this.slug()));
  protected readonly gallery = computed(() => {
    const profile = this.profile();
    return profile ? localizeArtistGallery(profile, this.languages.language()) : [];
  });
  protected readonly copy = this.languages.copy;
  protected readonly artist = computed(() => {
    const profile = this.profile();
    return profile ? localizeArtist(profile, this.languages.language()) : undefined;
  });
  protected readonly relatedReleases = computed(() => {
    const id = this.profile()?.id;
    return id ? releasesForArtist(id) : [];
  });
  protected readonly relatedVideos = computed(() => {
    const id = this.profile()?.id;
    const language = this.languages.language();
    return id ? videosForArtist(id).map((video) => localizeVideo(video, language)) : [];
  });
  protected readonly relatedShows = computed(() =>
    this.shows().filter((show) => show.artistSlug === this.slug()),
  );

  protected formatDateOnly(value: string): string {
    return formatDateOnly(value, this.languages.language());
  }
}
