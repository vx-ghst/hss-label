import type { SiteLocale } from './site-settings';

export type LegalPageId = 'legalNotice' | 'privacy';

export interface LegalDocument {
  readonly sections: readonly {
    readonly heading: string;
    readonly body: string;
  }[];
}

// Add each approved translation independently.
export const legalDocuments: Readonly<
  Record<LegalPageId, Readonly<Partial<Record<SiteLocale, LegalDocument>>>>
> = {
  legalNotice: {},
  privacy: {},
};
