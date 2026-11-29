const googleDenied = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
};

export class GoogleAnalytics {
  private script?: HTMLScriptElement;
  private loaded = false;
  private configured = false;
  private enabled = false;
  private readonly browser: Window & { dataLayer?: IArguments[] };

  constructor(
    private readonly document: Document,
    browser: Window,
    private readonly id: string,
    private readonly onLoad: () => void,
  ) {
    this.browser = browser;
  }

  setEnabled(enabled: boolean): void {
    Object.assign(this.browser, { [`ga-disable-${this.id}`]: !enabled });
    if (!enabled) {
      // In Basic mode, pause the tag locally without sending a consent update ping.
      this.enabled = false;
      for (const name of ['_ga', `_ga_${this.id.slice(2)}`]) {
        this.document.cookie = `${name}=; Max-Age=0; Path=/`;
      }
      return;
    }

    if (!this.enabled && this.configured) this.grant();
    this.enabled = true;
    if (this.script) return;

    const script = this.document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${this.id}`;
    this.browser.dataLayer ??= [];
    script.addEventListener(
      'load',
      () => {
        this.loaded = true;
        this.onLoad();
      },
      { once: true },
    );
    script.addEventListener(
      'error',
      () => {
        script.remove();
        this.script = undefined;
      },
      { once: true },
    );
    this.script = script;
    this.document.head.append(script);
  }

  setPage(context: Record<string, string>): boolean {
    if (!this.enabled || !this.loaded) return false;
    if (!this.configured) this.command('consent', 'default', googleDenied);
    this.command('set', context);
    if (!this.configured) {
      this.grant();
      this.command('js', new Date());
      this.command('config', this.id, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        ads_data_redaction: true,
        ignore_referrer: true,
        cookie_domain: 'none',
        cookie_expires: 90 * 86_400,
        cookie_update: false,
      });
      this.configured = true;
    }
    return true;
  }

  event(name: string, parameters: Record<string, string> = {}): void {
    if (this.enabled && this.configured) {
      this.command('event', name, { ...parameters, send_to: this.id });
    }
  }

  private grant(): void {
    this.command('consent', 'update', { ...googleDenied, analytics_storage: 'granted' });
  }

  private command(...args: unknown[]): void;
  private command(): void {
    // gtag.js distinguishes its command tuples from plain data layer arrays.
    this.browser.dataLayer?.push(arguments);
  }
}
