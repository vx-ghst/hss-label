import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  afterNextRender,
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { BehaviorSubject, fromEvent, merge } from 'rxjs';
import { ANALYTICS_SETTINGS } from './analytics-settings';
import { mediaProviderKeys, type MediaProvider } from './external-media';

export const CONSENT_STORAGE_KEY = 'hss-privacy-consent-v2';
const DAY_MS = 86_400_000;

export interface PrivacyChoice {
  readonly statistics: boolean;
  readonly marketing: boolean;
}

interface StoredChoice extends PrivacyChoice {
  readonly media: readonly MediaProvider[];
  readonly scope: string;
  readonly expiresAt: number;
}

@Injectable({ providedIn: 'root' })
export class PrivacyConsent {
  private readonly settings = inject(ANALYTICS_SETTINGS);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
    ? this.document.defaultView
    : null;
  private readonly scope = `${this.settings.ga4Id}:${this.settings.metaId}`;
  private readonly lifetime = this.settings.consentDays * DAY_MS;
  private readonly storedChoice = new BehaviorSubject<StoredChoice | null>(null);
  private readonly initialized = signal(false);
  private expiryTimer?: number;

  readonly availability: PrivacyChoice = {
    statistics: Boolean(this.settings.ga4Id),
    marketing: Boolean(this.settings.metaId),
  };
  readonly ready = this.initialized.asReadonly();
  readonly changes = this.storedChoice.asObservable();
  readonly choice = toSignal(this.changes, { initialValue: null });

  constructor() {
    const browser = this.browser;
    if (!browser) return;

    afterNextRender(() => {
      this.restore();
      this.initialized.set(true);
    });
    fromEvent<StorageEvent>(browser, 'storage')
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (this.ready() && (event.key === CONSENT_STORAGE_KEY || event.key === null))
          this.restore();
      });
    merge(fromEvent(browser, 'pageshow'), fromEvent(this.document, 'visibilitychange'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.expire());
    inject(DestroyRef).onDestroy(() => browser.clearTimeout(this.expiryTimer));
  }

  save({
    statistics,
    marketing,
    media = [],
  }: PrivacyChoice & { media?: readonly MediaProvider[] }): void {
    if (!this.browser || !this.ready()) return;
    this.persist({
      statistics: this.availability.statistics && statistics,
      marketing: this.availability.marketing && marketing,
      media: mediaProviderKeys.filter((provider) => media.includes(provider)),
      scope: this.scope,
      expiresAt: Date.now() + this.lifetime,
    });
  }

  allowsMedia(provider: MediaProvider): boolean {
    return this.choice()?.media.includes(provider) ?? false;
  }

  allowMedia(provider: MediaProvider): void {
    if (!this.browser || !this.ready()) return;
    this.expire();
    const current = this.storedChoice.value;
    if (current?.media.includes(provider)) return;
    if (current) this.persist({ ...current, media: [...current.media, provider] });
    else this.save({ statistics: false, marketing: false, media: [provider] });
  }

  private persist(record: StoredChoice): void {
    try {
      this.browser?.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Use the in-memory choice when browser storage is unavailable.
    }
    this.apply(record);
  }

  expire(): void {
    const record = this.storedChoice.value;
    if (!record || record.expiresAt > Date.now()) return;
    this.removeExpiredRecord();
    this.apply(null);
  }

  private restore(): void {
    let record: Partial<StoredChoice> | null = null;
    try {
      const saved = this.browser?.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved) record = JSON.parse(saved);
    } catch {
      // An unreadable record grants no permissions.
    }
    const now = Date.now();
    const expiresAt = record?.expiresAt;
    if (
      record?.scope === this.scope &&
      typeof record.statistics === 'boolean' &&
      typeof record.marketing === 'boolean' &&
      Array.isArray(record.media) &&
      record.media.every((provider) => mediaProviderKeys.includes(provider)) &&
      new Set(record.media).size === record.media.length &&
      typeof expiresAt === 'number' &&
      Number.isFinite(expiresAt) &&
      expiresAt > now &&
      expiresAt <= now + this.lifetime
    ) {
      this.apply({
        scope: this.scope,
        statistics: this.availability.statistics && record.statistics,
        marketing: this.availability.marketing && record.marketing,
        media: record.media,
        expiresAt,
      });
    } else {
      if (typeof expiresAt === 'number' && expiresAt <= now) this.removeExpiredRecord();
      this.apply(null);
    }
  }

  private removeExpiredRecord(): void {
    try {
      const storage = this.browser?.localStorage;
      const latest = storage?.getItem(CONSENT_STORAGE_KEY);
      if (!latest) return;
      const record = JSON.parse(latest) as Partial<StoredChoice> | null;
      if (typeof record?.expiresAt === 'number' && record.expiresAt <= Date.now()) {
        storage?.removeItem(CONSENT_STORAGE_KEY);
      }
    } catch {
      // Storage is optional for the in-memory expiry.
    }
  }

  private apply(record: StoredChoice | null): void {
    const browser = this.browser;
    if (!browser) return;
    browser.clearTimeout(this.expiryTimer);
    this.storedChoice.next(record);
    if (record) this.scheduleExpiry(browser, record.expiresAt);
  }

  private scheduleExpiry(browser: Window, expiresAt: number): void {
    const delay = expiresAt - Date.now();
    if (delay <= 0) {
      this.expire();
      return;
    }
    this.expiryTimer = browser.setTimeout(
      () => this.scheduleExpiry(browser, expiresAt),
      Math.min(delay, 2_147_483_647),
    );
  }
}
