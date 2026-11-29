import type { SiteLocale } from './site-settings';

export type LegalPageId = 'legalNotice' | 'privacy';

export interface LegalDocument {
  readonly sections: readonly {
    readonly heading: string;
    readonly body: string;
  }[];
}

export const legalDocuments: Readonly<
  Record<LegalPageId, Readonly<Partial<Record<SiteLocale, LegalDocument>>>>
> = {
  legalNotice: {},
  privacy: {
    fr: {
      sections: [
        {
          heading: 'Projet de politique de confidentialité — en cours de validation',
          body: 'Cette version décrit le fonctionnement prévu pour HighSchool Surgery. Les traitements facultatifs sont désactivés jusqu’à la validation de cette politique et à la configuration des services. Les coordonnées légales du responsable du traitement et le contact pour vos droits restent à confirmer. Retrouvez le contact du label sur la [page ASBL](/asbl).',
        },
        {
          heading: 'Vos choix sur ce site',
          body: 'Le site conserve votre langue et vos préférences de confidentialité dans le stockage local du navigateur. Le choix de confidentialité est valable six mois par défaut (180 jours, durée configurable). Vous pouvez accepter ou refuser les statistiques et le marketing séparément et modifier ou retirer votre accord à tout moment via « Préférences de confidentialité » en bas de page. Le refus laisse le site accessible. Le retrait arrête le suivi futur pour la catégorie concernée. Il n’efface pas les informations déjà reçues par les fournisseurs.',
        },
        {
          heading: 'Statistiques — Google Analytics 4',
          body: 'Avec votre consentement, Google Analytics 4 (Google Ireland Limited) mesure la fréquentation et les interactions avec les contenus musicaux. Google reçoit des informations techniques de connexion et de navigation, des identifiants de mesure pseudonymes, des chemins de page génériques et des événements musicaux. Les fiches sont mesurées par type, avec un chemin commun à chaque type. Les cookies `_ga` et `_ga_*` sont réglés pour expirer après 90 jours sans renouvellement automatique. La durée de conservation dans la propriété GA4 pour les données au niveau utilisateur ou événement est à confirmer (2 ou 14 mois pour une propriété standard). Les rapports agrégés suivent les règles de Google. [Informations sur la conservation chez Google](https://support.google.com/analytics/answer/7667196?hl=fr).',
        },
        {
          heading: 'Marketing — Meta Pixel',
          body: 'Avec votre consentement, le pixel image de Meta Platforms Ireland Limited mesure les visites et les interactions pour évaluer les campagnes musicales. Meta reçoit des informations techniques de connexion, un chemin de page générique et, selon l’événement, le type de fiche, la plateforme ou le type de clic. Le site ne crée pas de cookie Meta sur son propre domaine. Le navigateur peut joindre des cookies existants sur le domaine Meta selon ses réglages. Les durées de conservation des données d’événement chez Meta et des éventuelles audiences sont à confirmer dans les conditions et réglages applicables. [Politique de Meta relative aux cookies](https://www.facebook.com/policies/cookies/).',
        },
        {
          heading: 'Liens et lecteurs musicaux',
          body: 'Les événements musicaux décrivent des ouvertures de fiches ou des clics vers Spotify, Apple Music, Too.fm ou un pré-save. Un clic ne confirme ni écoute, ni achat, ni pré-save. Les lecteurs Spotify, Apple Music, YouTube et le cadre de pré-save Too.fm sont chargés à votre demande. Ouvrir un lecteur ou suivre un lien externe met votre navigateur en contact avec le service choisi, selon sa propre politique de confidentialité.',
        },
        {
          heading: 'Transferts internationaux et droits',
          body: 'Google et Meta peuvent traiter des données hors de l’Espace économique européen, notamment aux États-Unis. Les destinataires, pays, rôles et garanties de transfert applicables (décision d’adéquation lorsqu’elle s’applique ou clauses contractuelles types, selon le cas) restent à vérifier avant activation. Selon le traitement, vos droits comprennent notamment l’accès, la rectification, l’effacement, la limitation et la portabilité. Vous pouvez introduire une réclamation auprès de l’[Autorité de protection des données belge](https://www.autoriteprotectiondonnees.be/citoyen).',
        },
      ],
    },
    en: {
      sections: [
        {
          heading: 'Draft privacy policy — pending review',
          body: 'This draft describes how HighSchool Surgery plans to process data. Optional processing remains disabled until this policy is approved and the services are configured. The controller’s legal details and the contact for exercising your rights are still to be confirmed. You can reach the label through the [ASBL page](/asbl).',
        },
        {
          heading: 'Your choices on this site',
          body: 'The site remembers your language and privacy choices in your browser’s local storage. Your privacy choice is valid for six months by default (180 days, configurable). You can accept or reject statistics and marketing separately and change or withdraw consent at any time using “Privacy preferences” in the footer. You can still use the site if you decline. Withdrawal stops future tracking in that category. Data already received by providers is retained under their applicable rules.',
        },
        {
          heading: 'Statistics — Google Analytics 4',
          body: 'With your consent, Google Analytics 4 (Google Ireland Limited) measures visits and interactions with music content. Google receives technical connection and browsing information, pseudonymous analytics identifiers, generic page paths and music events. Content pages share a reporting path for each content type. The `_ga` and `_ga_*` cookies are set to expire after 90 days with automatic renewal turned off. GA4 property retention for user- or event-level data is to be confirmed (2 or 14 months for a standard property). Google’s rules govern aggregated reports. [Google’s data retention information](https://support.google.com/analytics/answer/7667196?hl=en).',
        },
        {
          heading: 'Marketing — Meta Pixel',
          body: 'With your consent, the image pixel by Meta Platforms Ireland Limited measures visits and interactions to assess music campaign performance. Meta receives technical connection information, a generic page path and, depending on the event, the content type, the platform or the type of click. The site sets no Meta cookie on its own domain. Your browser may include existing cookies on Meta’s domain, depending on its settings. Retention periods for event data and any audiences need to be confirmed under the applicable Meta terms and settings. [Meta’s cookie policy](https://www.facebook.com/policies/cookies/).',
        },
        {
          heading: 'Music links and players',
          body: 'Music events describe content views or clicks to Spotify, Apple Music, Too.fm or a pre-save. A click by itself does not confirm a stream, purchase or pre-save. The Spotify, Apple Music and YouTube players and the Too.fm pre-save frame load when requested. Opening a player or following an external link connects your browser to that service under its own privacy policy.',
        },
        {
          heading: 'International transfers and rights',
          body: 'Google and Meta may process data outside the European Economic Area, including in the United States. The relevant recipients, countries, roles and transfer safeguards (an adequacy decision where applicable or standard contractual clauses, as appropriate) need to be verified before activation. Depending on the processing, your rights include access, correction, erasure, restriction and portability. You can lodge a complaint with the [Belgian Data Protection Authority](https://www.dataprotectionauthority.be/citizen).',
        },
      ],
    },
  },
};
