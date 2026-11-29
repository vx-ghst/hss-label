import { Routes } from '@angular/router';
import type { LegalPageId } from './core/legal-content';
import { beatStarsShop, siteSettings } from './core/site-settings';

export type InfoPageKey = LegalPageId | 'notFound';
export type PageKey = InfoPageKey | 'home' | 'artist' | 'release' | 'asbl';

const beatsSection = siteSettings.sections.beats;
const beatsRedirect =
  beatsSection.enabled && (!beatsSection.hideWhenEmpty || beatStarsShop.player) ? '/#beats' : '/';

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
  { path: 'beats', pathMatch: 'full', redirectTo: beatsRedirect },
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
