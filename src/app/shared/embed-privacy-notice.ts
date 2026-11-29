import { Component, computed, inject, input } from '@angular/core';
import { mediaPrivacyUrl, mediaProviders, type MediaProvider } from '../core/external-media';
import { LanguageService } from '../core/language.service';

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
      {{ text.rememberMediaPermission }}
      <a class="text-link" [href]="privacyUrl()" target="_blank" rel="noopener noreferrer">
        {{ text.providerPrivacy(providerDetails().name) }} <span aria-hidden="true">↗</span>
      </a>
    </p>
  `,
})
export class EmbedPrivacyNotice {
  readonly provider = input.required<MediaProvider>();
  readonly noticeId = input.required<string>();
  protected readonly language = inject(LanguageService);
  protected readonly providerDetails = computed(() => mediaProviders[this.provider()]);
  protected readonly privacyUrl = computed(() =>
    mediaPrivacyUrl(this.provider(), this.language.language()),
  );
}
