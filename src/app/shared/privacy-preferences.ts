import {
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  InjectionToken,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  mediaPrivacyUrl,
  mediaProviderKeys,
  mediaProviders,
  type MediaProvider,
} from '../core/external-media';
import { LanguageService } from '../core/language.service';
import { PrivacyConsent, type PrivacyChoice } from '../core/privacy-consent.service';

export const OPEN_PRIVACY_PREFERENCES = new InjectionToken<() => void>('Open privacy preferences');

const labels = {
  fr: {
    summary:
      'Vous pouvez choisir les médias externes, les statistiques Google Analytics et la mesure des campagnes par Meta Pixel. Modifiez vos choix à tout moment dans les préférences de confidentialité.',
    media: 'Médias externes',
    mediaDetails:
      'Si vous les autorisez, les lecteurs visibles se chargent automatiquement. Les fournisseurs peuvent recevoir votre adresse IP, des informations sur votre connexion et votre navigateur ainsi que des données d’utilisation du lecteur. Selon le fournisseur, des cookies ou d’autres traceurs peuvent servir au fonctionnement du lecteur, à la mesure d’utilisation ou à la publicité.',
    essential: 'Strictement nécessaire',
    essentialDetails: 'Toujours actif. Le site mémorise vos choix de langue et de confidentialité.',
    statistics: 'Statistiques',
    statisticsDetails:
      'Google Analytics 4 mesure les visites et les interactions avec les contenus musicaux.',
    marketing: 'Marketing',
    marketingDetails:
      'Meta Pixel mesure les visites et les interactions utiles aux campagnes musicales.',
    unavailable: 'Actuellement désactivé sur ce site.',
    accept: 'Tout accepter',
    refuse: 'Tout refuser',
    customize: 'Personnaliser',
    save: 'Enregistrer mes choix',
    close: 'Fermer',
  },
  en: {
    summary:
      'You can choose external media, Google Analytics statistics and campaign measurement by Meta Pixel. Change your choices at any time in Privacy preferences.',
    media: 'External media',
    mediaDetails:
      'If you allow them, players load automatically when visible. Providers may receive your IP address, connection and browser information, and details about how you use the player. Depending on the provider, cookies or other trackers may be used to operate the player, measure usage or show ads.',
    essential: 'Strictly necessary',
    essentialDetails: 'Always on. The site remembers your language and privacy choices.',
    statistics: 'Statistics',
    statisticsDetails: 'Google Analytics 4 measures visits and interactions with music content.',
    marketing: 'Marketing',
    marketingDetails:
      'Meta Pixel measures visits and interactions relevant to our music campaigns.',
    unavailable: 'Currently disabled on this site.',
    accept: 'Accept all',
    refuse: 'Reject all',
    customize: 'Customize',
    save: 'Save my choices',
    close: 'Close',
  },
} as const;

@Component({
  selector: 'hss-privacy-preferences',
  imports: [RouterLink],
  templateUrl: './privacy-preferences.html',
  styleUrl: './privacy-preferences.scss',
})
export class PrivacyPreferences {
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  protected readonly consent = inject(PrivacyConsent);
  protected readonly text = computed(() => labels[this.language.language()]);
  protected readonly siteCopy = this.language.copy;
  protected readonly statistics = signal(false);
  protected readonly marketing = signal(false);
  protected readonly media = signal<readonly MediaProvider[]>([]);
  protected readonly providers = mediaProviders;
  protected readonly allMedia = mediaProviderKeys;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  openPreferences(): void {
    const current = this.consent.choice();
    this.statistics.set(current?.statistics ?? false);
    this.marketing.set(current?.marketing ?? false);
    this.media.set(current?.media ?? []);
    this.dialog().nativeElement.showModal();
  }

  protected privacyUrl(provider: MediaProvider): string {
    return mediaPrivacyUrl(provider, this.language.language());
  }

  protected setMedia(provider: MediaProvider, allowed: boolean): void {
    this.media.update((current) =>
      this.allMedia.filter((key) => (key === provider ? allowed : current.includes(key))),
    );
  }

  protected save(
    choice: PrivacyChoice & { media: readonly MediaProvider[] },
    dialog: HTMLDialogElement,
  ): void {
    const hadBannerFocus = this.document.activeElement?.closest('.privacy-banner') != null;
    if (dialog.open) dialog.close();
    this.consent.save(choice);
    if (hadBannerFocus || this.document.activeElement?.closest('.privacy-banner')) {
      this.document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }
}
