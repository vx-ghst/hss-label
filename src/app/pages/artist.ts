import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findPublishedArtistBySlug } from '../core/artists';
import { releases } from '../core/content';
import { ShowsService } from '../core/shows';
import { videosForArtist } from '../core/videos';
import { ArtistLinks } from '../shared/artist-links';
import { CarouselDirective } from '../shared/carousel.directive';
import { MarkdownContent } from '../shared/markdown-content';
import { YoutubePlayer } from '../shared/youtube-player';

@Component({
  imports: [ArtistLinks, CarouselDirective, MarkdownContent, RouterLink, YoutubePlayer],
  template: `
    @if (artist(); as profile) {
      <article class="page">
        <a class="text-link" routerLink="/" fragment="artists">← Artists</a>
        <h1>{{ profile.name }}</h1>
        <img
          class="profile-image"
          [src]="profile.image"
          [alt]="'Portrait de ' + profile.name"
          width="1000"
          height="720"
        />
        <hss-markdown-content [content]="profile.biography" />
        <hss-artist-links [links]="profile.links" [artistName]="profile.name" />
        @if (relatedReleases().length) {
          <section class="page-block">
            <h2>Releases</h2>
            <ul>
              @for (release of relatedReleases(); track release.title) {
                <li>{{ release.title }}</li>
              }
            </ul>
          </section>
        }
        @if (relatedVideos().length) {
          <section class="page-block artist-video-block" aria-labelledby="artist-videos-title">
            <h2 id="artist-videos-title">Videos</h2>
            <div
              class="profile-video-track"
              [hssCarousel]="relatedVideos().length"
              #videoCarousel="hssCarousel"
              tabindex="0"
              role="region"
              aria-roledescription="carrousel"
              aria-label="Vidéos de l’artiste. Utilisez les flèches gauche et droite."
            >
              @for (video of relatedVideos(); track video.id; let index = $index) {
                <article
                  class="profile-video-slide"
                  [attr.inert]="videoCarousel.activeIndex() === index ? null : ''"
                  [attr.aria-hidden]="videoCarousel.activeIndex() === index ? null : 'true'"
                  [attr.aria-label]="'Vidéo ' + (index + 1) + ' sur ' + relatedVideos().length"
                >
                  <hss-youtube-player
                    [youtubeId]="video.youtubeId"
                    [thumbnail]="video.thumbnail"
                    [title]="video.title"
                    [active]="videoCarousel.activeIndex() === index"
                  />
                  <div class="profile-video-copy">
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
                  </div>
                </article>
              }
            </div>
            @if (videoCarousel.hasMultipleItems()) {
              <div class="profile-video-nav" role="group" aria-label="Navigation des vidéos">
                <button
                  type="button"
                  aria-label="Vidéo précédente"
                  [disabled]="videoCarousel.activeIndex() === 0"
                  (click)="videoCarousel.select(videoCarousel.activeIndex() - 1)"
                >
                  ←
                </button>
                @for (video of relatedVideos(); track video.id; let index = $index) {
                  <button
                    class="profile-video-dot"
                    type="button"
                    [attr.aria-label]="'Afficher ' + video.title"
                    [attr.aria-current]="videoCarousel.activeIndex() === index ? 'true' : null"
                    (click)="videoCarousel.select(index)"
                  >
                    <span></span>
                  </button>
                }
                <button
                  type="button"
                  aria-label="Vidéo suivante"
                  [disabled]="videoCarousel.activeIndex() === relatedVideos().length - 1"
                  (click)="videoCarousel.select(videoCarousel.activeIndex() + 1)"
                >
                  →
                </button>
                <span class="sr-only" aria-live="polite">{{
                  relatedVideos()[videoCarousel.activeIndex()].title
                }}</span>
              </div>
            }
          </section>
        }
        @if (relatedShows().length) {
          <section class="page-block">
            <h2>Shows</h2>
            <ul>
              @for (show of relatedShows(); track show.title) {
                <li>
                  <time [attr.datetime]="show.startsAt">{{ show.startsAt.slice(0, 10) }}</time> ·
                  {{ show.title }} · {{ show.city }}
                </li>
              }
            </ul>
          </section>
        }
      </article>
    } @else {
      <div class="page">
        <h1>Artiste introuvable</h1>
        <a routerLink="/" fragment="artists">Retour aux artistes</a>
      </div>
    }
  `,
})
export class ArtistPage {
  readonly slug = input.required<string>();
  private readonly shows = inject(ShowsService).upcomingShows;
  protected readonly artist = computed(() => findPublishedArtistBySlug(this.slug()));
  protected readonly relatedReleases = computed(() =>
    releases.filter((release) => release.artistSlug === this.slug()),
  );
  protected readonly relatedVideos = computed(() =>
    this.artist() ? videosForArtist(this.artist()!.id) : [],
  );
  protected readonly relatedShows = computed(() =>
    this.shows().filter((show) => show.artistSlug === this.slug()),
  );

  protected formatDateOnly(value: string): string {
    const [year, month, day] = value.split('-');
    return `${day}.${month}.${year}`;
  }
}
