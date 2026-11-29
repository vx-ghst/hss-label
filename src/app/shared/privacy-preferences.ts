import {
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  InjectionToken,
  signal,
  untracked,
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
    title: 'Votre confidentialité',
    summary:
      'Avec votre accord, HSS intègre Spotify, Apple Music, YouTube, Too.fm et BeatStars pour la musique, les vidéos et le catalogue d’instrumentales. Ces fournisseurs peuvent recevoir des données de connexion et utiliser des cookies ou d’autres traceurs selon leurs finalités.',
    media: 'Médias externes',
    mediaDetails:
      'Après autorisation, les lecteurs visibles se chargent automatiquement. BeatStars se charge quand vous ouvrez son lecteur dans le Beatstore. Les fournisseurs peuvent recevoir votre adresse IP, des informations sur votre connexion et votre navigateur ainsi que des données d’utilisation du lecteur. Selon le fournisseur, des cookies ou d’autres traceurs peuvent servir au fonctionnement du lecteur, à la mesure d’utilisation ou à la publicité.',
    essential: 'Strictement nécessaire',
    essentialDetails: 'Toujours actif. Le site mémorise vos choix de langue et de confidentialité.',
    statistics: 'Statistiques',
    statisticsDetails:
      'Google Analytics 4 mesure les visites et les interactions avec les contenus musicaux.',
    marketing: 'Marketing',
    marketingDetails:
      'Meta Pixel mesure les visites et les interactions utiles aux campagnes musicales.',
    accept: 'Tout accepter',
    refuse: 'Tout refuser',
    customize: 'Personnaliser',
    save: 'Enregistrer mes choix',
    close: 'Fermer',
  },
  en: {
    title: 'Your privacy',
    summary:
      'With your permission, HSS embeds Spotify, Apple Music, YouTube, Too.fm and BeatStars for music, videos and the beats catalogue. These providers may receive connection data and use cookies or other trackers for their own purposes.',
    media: 'External media',
    mediaDetails:
      'Once allowed, players load automatically when visible. BeatStars loads when you open its player in the Beatstore. Providers may receive your IP address, connection and browser information, and details about how you use the player. Depending on the provider, cookies or other trackers may be used to operate the player, measure usage or show ads.',
    essential: 'Strictly necessary',
    essentialDetails: 'Always on. The site remembers your language and privacy choices.',
    statistics: 'Statistics',
    statisticsDetails: 'Google Analytics 4 measures visits and interactions with music content.',
    marketing: 'Marketing',
    marketingDetails:
      'Meta Pixel measures visits and interactions relevant to our music campaigns.',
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
  protected readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  protected readonly consent = inject(PrivacyConsent);
  protected readonly text = computed(() => labels[this.language.language()]);
  protected readonly siteCopy = this.language.copy;
  protected readonly statistics = signal(false);
  protected readonly marketing = signal(false);
  protected readonly media = signal<readonly MediaProvider[]>([]);
  protected readonly providers = mediaProviders;
  protected readonly allMedia = mediaProviderKeys;
  protected readonly mode = signal<'notice' | 'preferences'>('notice');

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private opener: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (!this.consent.ready()) return;
      const choice = this.consent.choice();
      untracked(() => {
        if (!choice) this.openDialog('notice');
        else if (this.mode() === 'notice' && this.dialog().nativeElement.open) {
          this.dialog().nativeElement.close();
        }
      });
    });
  }

  openPreferences(): void {
    const current = this.consent.choice();
    this.statistics.set(current?.statistics ?? false);
    this.marketing.set(current?.marketing ?? false);
    this.media.set(current?.media ?? []);
    this.openDialog('preferences');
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
    this.consent.save(choice);
    dialog.close();
  }

  protected restoreFocus(): void {
    const target = this.opener?.isConnected
      ? this.opener
      : this.document.getElementById('main-content');
    target?.focus({ preventScroll: true });
    this.opener = null;
  }

  private openDialog(mode: 'notice' | 'preferences'): void {
    const dialog = this.dialog().nativeElement;
    this.mode.set(mode);
    if (!dialog.open) {
      if (typeof dialog.showModal !== 'function') return;
      const focused = this.document.activeElement;
      this.opener =
        focused instanceof HTMLElement && focused !== this.document.body ? focused : null;
      dialog.showModal();
    }
    this.heading().nativeElement.focus({ preventScroll: true });
  }
}
