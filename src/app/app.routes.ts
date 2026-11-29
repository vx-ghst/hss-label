import { Routes } from '@angular/router';
import type { LegalPageId } from './core/legal-content';
import { beatsReady } from './core/publication';

export type InfoPageKey = LegalPageId | 'notFound';
export type PageKey = InfoPageKey | 'home' | 'artist' | 'release' | 'asbl' | 'beats';

function pageData(page: PageKey) {
  return { page };
}

export const routes: Routes = [
  {
    path: '',
    data: pageData('home'),
    loadComponent: () => import('./home/home').then((module) => module.Home),
  },
  {
    path: 'artistes/:slug',
    data: pageData('artist'),
    loadComponent: () => import('./pages/artist').then((module) => module.ArtistPage),
  },
  {
    path: 'releases/:slug',
    data: pageData('release'),
    loadComponent: () => import('./pages/release').then((module) => module.ReleasePage),
  },
  {
    path: 'asbl',
    data: pageData('asbl'),
    loadComponent: () => import('./pages/asbl').then((module) => module.AsblPage),
  },
  ...(beatsReady
    ? [
        {
          path: 'beats',
          data: pageData('beats'),
          loadComponent: () => import('./pages/beats').then((module) => module.BeatsPage),
        },
      ]
    : []),
  {
    path: 'mentions-legales',
    data: pageData('legalNotice'),
    loadComponent: () => import('./pages/info').then((module) => module.InfoPage),
  },
  {
    path: 'confidentialite',
    data: pageData('privacy'),
    loadComponent: () => import('./pages/info').then((module) => module.InfoPage),
  },
  {
    path: '**',
    data: pageData('notFound'),
    loadComponent: () => import('./pages/info').then((module) => module.InfoPage),
  },
];
