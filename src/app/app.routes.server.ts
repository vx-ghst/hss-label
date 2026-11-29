import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { publishedArtists } from './core/artists';
import { publishedReleases } from './core/releases';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'artistes/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    async getPrerenderParams() {
      return publishedArtists.map(({ slug }) => ({ slug }));
    },
  },
  {
    path: 'releases/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    async getPrerenderParams() {
      return publishedReleases.map(({ slug }) => ({ slug }));
    },
  },
  { path: '**', renderMode: RenderMode.Prerender },
];
