export type VideoPublicationStatus = 'draft' | 'published';
export type VideoLocale = 'fr' | 'en';

export interface VideoTranslation {
  readonly description: string;
}

export interface Video {
  readonly id: string;
  readonly slug: string;
  readonly status: VideoPublicationStatus;
  readonly title: string;
  readonly description: string;
  readonly youtubeUrl?: string;
  readonly youtubeId?: string;
  readonly thumbnail: string;
  readonly date: string;
  readonly artistIds: readonly string[];
  readonly featured: boolean;
  readonly sortOrder: number;
  readonly translations: Readonly<Partial<Record<VideoLocale, VideoTranslation>>>;
}
