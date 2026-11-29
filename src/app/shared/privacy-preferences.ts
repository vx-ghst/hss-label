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
import { LanguageService } from '../core/language.service';
import { PrivacyConsent, type PrivacyChoice } from '../core/privacy-consent.service';

export const OPEN_PRIVACY_PREFERENCES = new InjectionToken<() => void>('Open privacy preferences');

const labels = {
  fr: {
    summary:
      'Avec votre accord, Google Analytics mesure les visites et Meta Pixel mesure les performances de nos campagnes musicales. Vous pouvez changer vos choix à tout moment.',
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
      'With your permission, Google Analytics measures visits and Meta Pixel measures how our music campaigns perform. You can change your choices at any time.',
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
  protected readonly configured =
    this.consent.availability.statistics || this.consent.availability.marketing;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  openPreferences(): void {
    const current = this.consent.choice();
    this.statistics.set(current?.statistics ?? false);
    this.marketing.set(current?.marketing ?? false);
    this.dialog().nativeElement.showModal();
  }

  protected save(choice: PrivacyChoice, dialog: HTMLDialogElement): void {
    const hadBannerFocus = this.document.activeElement?.closest('.privacy-banner') != null;
    if (dialog.open) dialog.close();
    this.consent.save(choice);
    if (hadBannerFocus || this.document.activeElement?.closest('.privacy-banner')) {
      this.document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }
}
