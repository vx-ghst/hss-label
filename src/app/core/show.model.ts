import type { SiteLocale } from './site-settings';

export type ShowStatus = 'announced' | 'sold_out' | 'cancelled';

export interface Show {
  readonly id: string;
  readonly slug: string;
  readonly status: 'published';
  readonly title: string;
  readonly startsAt: string;
  readonly endsAt?: string;
  readonly venue: string;
  readonly city: string;
  readonly country: string;
  readonly artistIds: readonly string[];
  readonly eventStatus: ShowStatus;
  readonly ticketUrl?: string;
  readonly translations: Readonly<Partial<Record<SiteLocale, { readonly title: string }>>>;
}
