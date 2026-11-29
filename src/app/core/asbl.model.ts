export type AsblLocale = 'fr' | 'en';

export interface AsblActivity {
  readonly title: string;
  readonly description: string;
  readonly image: string;
}

export interface AsblExternalLink {
  readonly label: string;
  readonly url: string;
}

export interface AsblTeamMember {
  readonly artistId: string;
  readonly role: string;
  readonly description: string;
}

export interface AsblTranslation {
  readonly title: string;
  readonly eyebrow: string;
  readonly introduction: string;
  readonly presentation: string;
  readonly missions: string;
  readonly activities: readonly AsblActivity[];
  readonly team?: readonly AsblTeamMember[];
  readonly externalLinks: readonly AsblExternalLink[];
}

export interface AsblContent extends AsblTranslation {
  readonly image: string;
  readonly email: string;
  readonly phone: string;
  readonly translations: Readonly<Partial<Record<AsblLocale, AsblTranslation>>>;
}
