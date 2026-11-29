import { Component, computed, inject, input } from '@angular/core';
import { LanguageService } from '../core/language.service';

const providers = {
  spotify: {
    name: 'Spotify',
    privacy: 'https://www.spotify.com/be-fr/legal/privacy-policy/',
  },
  appleMusic: {
    name: 'Apple Music',
    privacy: 'https://www.apple.com/legal/privacy/data/fr/apple-music/',
    privacyEn: 'https://www.apple.com/legal/privacy/data/en/apple-music/',
  },
  youtube: {
    name: 'YouTube',
    privacy: 'https://policies.google.com/privacy?hl=fr',
    privacyEn: 'https://policies.google.com/privacy?hl=en',
  },
  tooFm: {
    name: 'Too.fm',
    privacy: 'https://toolost.com/privacy-policy',
  },
};

@Component({
  selector: 'hss-embed-privacy-notice',
  styles: `
    :host {
      display: block;
    }
    p {
      font-size: 0.875rem;
    }
  `,
  template: `
    @let text = language.copy();
    <p [id]="noticeId()">
      {{ text.embedConnection(providerDetails().name) }}
      {{ text.embedTrackers[provider()] }}
      <a class="text-link" [href]="privacyUrl()" target="_blank" rel="noopener noreferrer">
        {{ text.providerPrivacy(providerDetails().name) }} <span aria-hidden="true">↗</span>
      </a>
    </p>
  `,
})
export class EmbedPrivacyNotice {
  readonly provider = input.required<keyof typeof providers>();
  readonly noticeId = input.required<string>();
  protected readonly language = inject(LanguageService);
  protected readonly providerDetails = computed(() => providers[this.provider()]);
  protected readonly privacyUrl = computed(() => {
    const provider = this.providerDetails();
    return this.language.language() === 'en' && 'privacyEn' in provider
      ? provider.privacyEn
      : provider.privacy;
  });
}
