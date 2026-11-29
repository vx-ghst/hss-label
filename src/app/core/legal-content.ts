import type { SiteLocale } from './site-settings';

export type LegalPageId = 'legalNotice' | 'privacy';

interface LegalDocument {
  readonly sections: readonly {
    readonly heading: string;
    readonly body: string;
    readonly privacyPreferences?: true;
  }[];
}

const publisher = {
  name: 'High School Surgery ASBL',
  abbreviation: 'H.S.S.',
  enterpriseNumber: '1034.926.949',
  vatNumber: 'BE 1034.926.949',
  register: 'RPM Liège',
  email: 'highschoolsurgery@gmail.com',
  website: 'https://highschoolsurgery.pages.dev/',
} as const;

const contact = `[${publisher.email}](mailto:${publisher.email})`;
const website = `[${publisher.website}](${publisher.website})`;

export const LEGAL_UPDATED_ON = '2026-11-29';

export const legalDocuments: Readonly<
  Record<LegalPageId, Readonly<Record<SiteLocale, LegalDocument>>>
> = {
  legalNotice: {
    fr: {
      sections: [
        {
          heading: 'Éditeur du site',
          body: `**${publisher.name} (${publisher.abbreviation})** est une association sans but lucratif de droit belge. Elle édite le site ${website}, qui présente son label, ses artistes, leurs œuvres et sorties musicales, ainsi que ses activités associatives.

- **Siège social** · Quai Saint-Léonard 10, boîte 12, 4000 Liège, Belgique.
- **Numéro d’entreprise (BCE)** · ${publisher.enterpriseNumber}.
- **Numéro de TVA** · ${publisher.vatNumber}.
- **Registre des personnes morales** · ${publisher.register}.
- **Contact** · ${contact}.`,
        },
        {
          heading: 'Hébergement',
          body: 'Le site est hébergé par Cloudflare, Inc. via [Cloudflare Pages](https://developers.cloudflare.com/pages/). Le prestataire assure l’hébergement et la distribution technique des pages. L’ASBL assure leur édition.',
        },
        {
          heading: 'Droits sur les contenus et les marques',
          body: 'Les textes, visuels, photographies, enregistrements, vidéos et autres œuvres présentés sur le site appartiennent à leurs titulaires respectifs. Leur reproduction ou réutilisation est soumise à l’autorisation des titulaires concernés, sauf autorisation ou exception prévue par la loi. Les noms, marques et logos des plateformes tierces sont utilisés pour identifier leurs services et restent la propriété de leurs titulaires.',
        },
        {
          heading: 'Liens externes et responsabilité',
          body: `Les liens vers les plateformes musicales, les réseaux sociaux et les autres sites tiers sont proposés pour faciliter l’accès à leurs contenus. Ces services fixent leurs propres conditions et peuvent modifier ou retirer leurs contenus. L’ASBL répond de ses propres actes dans les conditions prévues par la loi. Vous pouvez signaler une erreur ou un problème de droits à ${contact}.`,
        },
      ],
    },
    en: {
      sections: [
        {
          heading: 'Site publisher',
          body: `**${publisher.name} (${publisher.abbreviation})** is a nonprofit association governed by Belgian law. It publishes ${website}, which presents its label, its artists, their work and music releases, and the association’s activities.

- **Registered office** · Quai Saint-Léonard 10, box 12, 4000 Liège, Belgium.
- **Enterprise number (Belgian Crossroads Bank for Enterprises)** · ${publisher.enterpriseNumber}.
- **VAT number** · ${publisher.vatNumber}.
- **Register of Legal Entities** · ${publisher.register}.
- **Contact** · ${contact}.`,
        },
        {
          heading: 'Hosting',
          body: 'Cloudflare, Inc. hosts the site through [Cloudflare Pages](https://developers.cloudflare.com/pages/). The provider hosts and delivers the pages. The association is their publisher.',
        },
        {
          heading: 'Content rights and trademarks',
          body: 'Text, artwork, photographs, recordings, videos and other works shown on the site belong to their respective rights holders. Reproduction or reuse requires permission from the relevant rights holders, unless permitted by law. Third-party names, trademarks and logos identify those services and remain the property of their respective owners.',
        },
        {
          heading: 'External links and responsibility',
          body: `Links to music platforms, social networks and other third-party sites make their content easier to find. Those services set their own terms and may change or remove their content. The association is responsible for its own acts to the extent provided by law. You can report an error or a rights concern to ${contact}.`,
        },
      ],
    },
  },
  privacy: {
    fr: {
      sections: [
        {
          heading: 'Responsable du traitement',
          body: `**${publisher.name}**, Quai Saint-Léonard 10, boîte 12, 4000 Liège, Belgique, est responsable des traitements dont elle détermine les finalités et les moyens sur ce site. Vous pouvez la contacter à ${contact} pour toute question ou demande relative à vos données.`,
        },
        {
          heading: 'Hébergement et sécurité du site',
          body: `Cloudflare, Inc. distribue les pages et les fichiers du site via Cloudflare Pages. Les requêtes peuvent contenir votre adresse IP, l’heure de la requête, la ressource demandée et des informations sur votre navigateur. Cloudflare peut conserver des données techniques dans ses journaux pour fournir, sécuriser et maintenir le service. Pour HSS, la base est l’intérêt légitime à rendre le site disponible et sûr (article 6, paragraphe 1, f du RGPD).

Cloudflare et ses prestataires techniques peuvent traiter ces données en Europe et aux États-Unis. La durée dépend de la finalité du journal et des paramètres et conditions du service. [Politique de Cloudflare](https://www.cloudflare.com/privacypolicy/).`,
        },
        {
          heading: 'Langue et préférences de confidentialité',
          body: `Le site garde votre choix de langue et vos préférences de confidentialité dans le stockage local de votre navigateur pour appliquer les réglages que vous demandez. L’ASBL a un intérêt légitime à mémoriser ces choix et à faire respecter le refus comme l’accord. La langue reste enregistrée jusqu’au changement du réglage ou à l’effacement du stockage. Le choix de confidentialité expire après 180 jours par défaut.

Vous pouvez tout accepter, tout refuser ou choisir séparément les fournisseurs de la catégorie Médias externes et, lorsqu’elles sont disponibles, les catégories Statistiques et Marketing. Vous pouvez modifier ou retirer chaque accord à tout moment ici ou via le pied de page. Le refus laisse le site accessible. Le retrait arrête la collecte future par le site pour la catégorie concernée, sans affecter la licéité du traitement antérieur. Vous pouvez demander séparément l’effacement des données déjà reçues, selon les conditions applicables.`,
          privacyPreferences: true,
        },
        {
          heading: 'Statistiques avec Google Analytics 4',
          body: `Lorsque GA4 est activé sur le site, la balise Google se charge seulement après votre accord pour les statistiques (article 6, paragraphe 1, a du RGPD). HSS utilise Google Analytics 4, fourni par Google Ireland Limited, pour mesurer l’audience, la navigation, les consultations des fiches artistes et sorties, ainsi que les clics vers Spotify, Apple Music, Too.fm et les pré-saves. Les consultations sont regroupées par type de fiche.

Les événements définis par HSS envoient des chemins de page génériques, le type de contenu et, selon l’action, la plateforme ou le type de clic. Google peut aussi recevoir des informations techniques sur la connexion, le navigateur ou l’appareil, ainsi que des identifiants pseudonymes de mesure. Les cookies \`_ga\` et \`_ga_*\` utilisés par cette intégration sont configurés pour expirer après 90 jours, sans renouvellement automatique. La durée de conservation chez Google pour les données au niveau utilisateur et événement dépend du réglage de la propriété (2 ou 14 mois pour une propriété standard). Le réglage du compte HSS reste à confirmer. [Conservation dans GA4](https://support.google.com/analytics/answer/7667196?hl=fr).`,
        },
        {
          heading: 'Mesure des campagnes avec Meta Pixel',
          body: `Lorsque le pixel est activé sur le site, votre accord pour le marketing est requis (article 6, paragraphe 1, a du RGPD). HSS mesure les pages vues, les consultations de fiches et les clics musicaux utiles à l’évaluation de ses campagnes. Le navigateur envoie une requête d’image à Meta Platforms Ireland Limited. Elle indique l’identifiant du pixel, le nom et l’heure de l’événement, un chemin générique du site et, selon l’action, le type de fiche, la plateforme ou le type de clic.

Meta reçoit aussi les données techniques de la connexion, notamment l’adresse IP. Selon le navigateur, la requête peut inclure des cookies existants du domaine Meta. L’intégration de HSS se limite à ce pixel image et ne dépose aucun cookie Meta sur le domaine de HSS. Cette configuration limite le rapprochement des événements avec une campagne. La durée de conservation des événements chez Meta dépend de ses conditions et des réglages du compte HSS, qui restent à confirmer. [Politique de Meta relative aux cookies](https://www.facebook.com/policies/cookies/).`,
        },
        {
          heading: 'Lecteurs intégrés, liens et pré-saves',
          body: `La catégorie Médias externes permet le chargement des lecteurs Spotify, Apple Music et YouTube, du pré-save intégré Too.fm lorsqu’une sortie le propose et du catalogue BeatStars. Vous pouvez autoriser chaque fournisseur dans les préférences de confidentialité ou directement depuis son emplacement. Votre choix est mémorisé sur HSS. Les lecteurs Spotify, Apple Music et YouTube autorisés se chargent lorsqu’ils sont visibles. Le lecteur BeatStars se charge quand vous l’ouvrez dans le Beatstore. BeatStars gère l’écoute et l’achat des licences. YouTube utilise le mode de confidentialité avancé sur \`youtube-nocookie.com\`. Les choix Statistiques et Marketing règlent séparément les outils de mesure de HSS.

Quand le lecteur se charge ou que vous l’utilisez, le fournisseur peut recevoir votre adresse IP, des informations techniques sur votre connexion et votre navigateur, ainsi que des données d’utilisation du lecteur. Il peut utiliser des cookies ou d’autres formes de stockage pour fournir le service, mesurer son utilisation et, selon le fournisseur, diffuser des publicités. L’accord donné sur HSS porte sur le chargement du média intégré. Consultez la politique du fournisseur pour ses autres traitements. Retirer l’accord dans les préférences retire les cadres concernés et empêche leur rechargement. Les données déjà reçues et les traceurs déjà déposés chez le fournisseur relèvent de sa politique et des réglages de votre navigateur.

Les liens directs permettent d’écouter ou de regarder sur la plateforme sans activer le lecteur intégré sur HSS. Les liens externes vers Too.fm, les plateformes musicales et les réseaux sociaux ouvrent le service choisi, qui applique sa propre politique. Un clic mesuré par HSS signale une intention d’accéder au service. L’écoute, l’achat et la confirmation d’un pré-save relèvent du service externe.

[Spotify](https://www.spotify.com/be-fr/legal/privacy-policy/) · [Apple Music](https://www.apple.com/legal/privacy/data/fr/apple-music/) · [Too.fm et Too Lost](https://toolost.com/privacy-policy) · [YouTube et Google](https://policies.google.com/privacy?hl=fr) · [BeatStars](https://www.beatstars.com/privacy-policy).`,
        },
        {
          heading: 'Communications avec l’ASBL',
          body: `Si vous écrivez à ${contact}, l’ASBL traite votre adresse, le contenu du message et, le cas échéant, votre nom et les pièces jointes que vous fournissez. Ces données servent à répondre et à assurer le suivi de votre demande. La base est l’intérêt légitime à gérer les échanges du label ou, pour une demande faite en vue d’une prestation, la prise de mesures précontractuelles à votre demande (article 6, paragraphe 1, f ou b du RGPD). Une adresse de retour et les éléments utiles sont nécessaires pour pouvoir répondre.

Les personnes habilitées de l’ASBL et Google pour la fourniture de Gmail peuvent avoir accès à ces messages. Ils sont conservés le temps nécessaire à la réponse et au suivi. Une obligation légale ou la nécessité de conserver une preuve peut justifier une durée plus longue. [Règles de confidentialité de Google](https://policies.google.com/privacy?hl=fr).`,
        },
        {
          heading: 'Profils, crédits et contenus éditoriaux',
          body: 'Pour présenter le label, les œuvres et la vie associative, HSS publie des noms ou pseudonymes artistiques, des portraits, des biographies, des rôles et des crédits issus de ses contenus éditoriaux. Ces informations sont accessibles au public. L’ASBL s’appuie sur son intérêt légitime à présenter ses activités et à créditer les contributions (article 6, paragraphe 1, f du RGPD), sous réserve des droits des personnes concernées. Les données restent publiées tant que la présentation ou le crédit le justifie, sous réserve des demandes de retrait et obligations applicables.',
        },
        {
          heading: 'Transferts hors de l’Espace économique européen',
          body: `Cloudflare, Google et Meta peuvent traiter des données hors de l’EEE, notamment aux États-Unis, dans le cadre des services décrits. Selon le service et le destinataire, le transfert peut relever d’une décision d’adéquation, y compris du cadre UE–États-Unis pour un destinataire couvert, ou de clauses contractuelles types. Vous pouvez demander à ${contact} quelles garanties s’appliquent à votre situation et comment en obtenir une copie. [Accord de traitement de Cloudflare](https://www.cloudflare.com/cloudflare-customer-dpa/) · [Cadre juridique des transferts de Google](https://policies.google.com/privacy/frameworks?hl=fr) · [Politique de confidentialité de Meta](https://www.facebook.com/privacy/policy/).`,
        },
        {
          heading: 'Vos droits et vos recours',
          body: `Selon les conditions et exceptions prévues par le RGPD, vous pouvez demander l’accès à vos données, leur rectification ou leur effacement, la limitation du traitement, ou la portabilité. Vous pouvez vous opposer à un traitement fondé sur l’intérêt légitime dans les conditions applicables. Vous pouvez retirer votre consentement à tout moment. Les traitements décrits ne comportent pas de décision individuelle de HSS fondée exclusivement sur un traitement automatisé produisant des effets juridiques ou similaires.

Adressez vos demandes à ${contact}. Vous pouvez aussi [introduire une plainte auprès de l’Autorité de protection des données belge](https://www.autoriteprotectiondonnees.be/citoyen/agir/introduire-une-plainte).`,
        },
      ],
    },
    en: {
      sections: [
        {
          heading: 'Data controller',
          body: `**${publisher.name}**, Quai Saint-Léonard 10, box 12, 4000 Liège, Belgium, is the controller for the processing whose purposes and means it determines on this site. Contact the association at ${contact} with any questions or requests about your data.`,
        },
        {
          heading: 'Hosting and site security',
          body: `Cloudflare, Inc. delivers the site’s pages and files through Cloudflare Pages. Requests may contain your IP address, the time of the request, the resource requested and browser information. Cloudflare may retain technical data in its logs to provide, secure and maintain the service. HSS relies on its legitimate interest in keeping the site available and secure (Article 6(1)(f) GDPR).

Cloudflare and its technical service providers may process this data in Europe and the United States. Retention depends on the purpose of the log and the service settings and terms. [Cloudflare’s privacy policy](https://www.cloudflare.com/privacypolicy/).`,
        },
        {
          heading: 'Language and privacy preferences',
          body: `The site saves your language and privacy preferences in your browser’s local storage to apply the settings you request. The association has a legitimate interest in remembering your settings and honouring your choices, including refusals. The language setting stays in the browser until you change it or clear the storage. The privacy choice expires after 180 days by default.

You can accept all, reject all or choose each External media provider separately, along with Statistics and Marketing when available. You can change or withdraw each choice at any time here or through the footer. You can still access the site if you decline. Withdrawal stops future collection by the site for that category without affecting the lawfulness of earlier processing. You can separately request erasure of data already received, subject to the applicable conditions.`,
          privacyPreferences: true,
        },
        {
          heading: 'Statistics with Google Analytics 4',
          body: `When GA4 is enabled on the site, the Google tag loads only after you consent to statistics (Article 6(1)(a) GDPR). HSS uses Google Analytics 4, provided by Google Ireland Limited, to measure visits, navigation, views of artist and release pages, and clicks to Spotify, Apple Music, Too.fm and pre-saves. Content views are grouped by content type.

HSS-defined events send generic page paths, the type of content and, depending on the action, the platform or type of click. Google may also receive technical information about your connection, browser or device and pseudonymous measurement identifiers. The \`_ga\` and \`_ga_*\` cookies used by this integration are set to expire after 90 days without automatic renewal. Google’s user- and event-level retention depends on the property setting (2 or 14 months for a standard property). The setting for HSS’s account is still to be confirmed. [GA4 data retention](https://support.google.com/analytics/answer/7667196?hl=en).`,
        },
        {
          heading: 'Campaign measurement with Meta Pixel',
          body: `When the pixel is enabled on the site, it requires your consent to marketing (Article 6(1)(a) GDPR). HSS measures page views, content views and music clicks to assess its campaigns. Your browser sends an image request to Meta Platforms Ireland Limited. It includes the pixel ID, event name and time, a generic site path and, depending on the action, the type of content, platform or type of click.

Meta also receives technical connection data, including your IP address. Depending on your browser, the request may include existing cookies from Meta’s domain. HSS’s integration is limited to this image pixel and sets no Meta cookies on the HSS domain. This setup limits the ability to attribute events to campaigns. Meta’s event retention depends on its terms and the HSS account settings, which are still to be confirmed. [Meta’s cookie policy](https://www.facebook.com/policies/cookies/).`,
        },
        {
          heading: 'Embedded players, links and pre-saves',
          body: `The External media category covers Spotify, Apple Music and YouTube players, the Too.fm pre-save embed when a release offers it, and the BeatStars catalogue. You can allow each provider in Privacy preferences or directly from the player’s placeholder. HSS remembers your choice. Allowed Spotify, Apple Music and YouTube players load when visible. The BeatStars player loads when you open it in the Beatstore. BeatStars handles playback and licence purchases. YouTube uses privacy-enhanced mode on \`youtube-nocookie.com\`. The Statistics and Marketing choices control HSS measurement tools separately.

When the player loads or you use it, the provider may receive your IP address, technical connection and browser information, and details of how you use the player. The provider may use cookies or other types of storage to deliver the service, measure usage and, depending on the provider, show ads. Your choice on HSS applies to loading the embed. See the provider’s policy for its other processing. Withdrawing permission in Privacy preferences removes the relevant frames and stops them from loading again. Data already received and trackers already stored by the provider are subject to its policy and your browser settings.

Direct links let you listen or watch on the platform without enabling the HSS embed. External links to Too.fm, music platforms and social networks open the service you choose, under its own privacy policy. A click measured by HSS signals an intention to access the service. Listening, purchasing and confirming a pre-save take place with the external service.

[Spotify (French)](https://www.spotify.com/be-fr/legal/privacy-policy/) · [Apple Music](https://www.apple.com/legal/privacy/data/en/apple-music/) · [Too.fm and Too Lost](https://toolost.com/privacy-policy) · [YouTube and Google](https://policies.google.com/privacy?hl=en) · [BeatStars](https://www.beatstars.com/privacy-policy).`,
        },
        {
          heading: 'Communications with the association',
          body: `If you email ${contact}, the association processes your address, the contents of the message and, where applicable, the name and attachments you supply. This allows the association to reply and follow up. The basis is the legitimate interest in handling correspondence or, if you enquire about a service, taking steps at your request before entering into a contract (Article 6(1)(f) or (b) GDPR). A reply address and relevant information are needed to answer you.

Authorised people at the association and Google as the provider of Gmail may have access to those messages. They are kept as long as needed to reply and follow up. A legal obligation or the need to preserve evidence may justify keeping them longer. [Google’s privacy policy](https://policies.google.com/privacy?hl=en).`,
        },
        {
          heading: 'Profiles, credits and editorial content',
          body: 'To present the label, its releases and the association’s activities, HSS publishes artists’ names or stage names, portraits, biographies, roles and credits from its editorial material. This information is publicly accessible. The association relies on its legitimate interest in presenting its activities and crediting contributors (Article 6(1)(f) GDPR), subject to the rights of those concerned. This data remains published for as long as the profile or credit warrants it, subject to removal requests and applicable obligations.',
        },
        {
          heading: 'Transfers outside the European Economic Area',
          body: `Cloudflare, Google and Meta may process data outside the EEA, including in the United States, in connection with the services described. Depending on the service and recipient, a transfer may be covered by an adequacy decision, including the EU–US framework for covered recipients, or by standard contractual clauses. Contact ${contact} to ask which safeguards apply to your situation and how to obtain a copy. [Cloudflare’s data processing addendum](https://www.cloudflare.com/cloudflare-customer-dpa/) · [Google’s data transfer frameworks](https://policies.google.com/privacy/frameworks?hl=en) · [Meta’s privacy policy](https://www.facebook.com/privacy/policy/).`,
        },
        {
          heading: 'Your rights and complaints',
          body: `Subject to the conditions and exceptions under the GDPR, you can request access to your data, rectification or erasure, restriction of processing, or portability. You can object to processing based on legitimate interests where applicable. You can withdraw consent at any time. The processing described here involves no individual decision by HSS based solely on automated processing that has legal or similarly significant effects.

Send requests to ${contact}. You can also [lodge a complaint with the Belgian Data Protection Authority (French)](https://www.autoriteprotectiondonnees.be/citoyen/agir/introduire-une-plainte).`,
        },
      ],
    },
  },
};
