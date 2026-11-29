import { DOCUMENT, inject, InjectionToken } from '@angular/core';

export interface AnalyticsSettings {
  readonly ga4Id: string;
  readonly metaId: string;
  readonly consentDays: number;
}

export const DEFAULT_CONSENT_DAYS = 180;
export const ANALYTICS_SETTINGS = new InjectionToken<AnalyticsSettings>('HSS analytics settings', {
  providedIn: 'root',
  factory: () => {
    const document = inject(DOCUMENT);
    const meta = (name: string) =>
      document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content ?? '';
    const days = Number(meta('hss-consent-days'));
    return {
      ga4Id: meta('hss-ga4-measurement-id'),
      metaId: meta('hss-meta-pixel-id'),
      consentDays: Number.isInteger(days) && days >= 1 && days <= 365 ? days : DEFAULT_CONSENT_DAYS,
    };
  },
});
