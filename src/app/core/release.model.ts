import type { SiteLocale } from './site-settings';

export interface ReleasePreview {
  readonly title: string;
  readonly file: string;
}

export interface Release {
  readonly id: string;
  readonly slug: string;
  readonly status: 'draft' | 'published';
  readonly releaseState: 'upcoming' | 'available';
  readonly title: string;
  readonly type: 'single' | 'ep' | 'album' | 'mixtape';
  readonly label: string;
  readonly description: string;
  readonly image: string;
  readonly date: string;
  readonly artistIds: readonly string[];
  readonly featuredArtistIds: readonly string[];
  readonly featured: boolean;
  readonly sortOrder: number;
  readonly presaveUrl: string;
  readonly embedPresave: boolean;
  readonly listenUrl: string;
  readonly spotifyUrl: string;
  readonly appleMusicUrl: string;
  readonly previews: readonly ReleasePreview[];
  readonly links: readonly { readonly label: string; readonly url: string }[];
  readonly translations: Readonly<Partial<Record<SiteLocale, { readonly description: string }>>>;
}
