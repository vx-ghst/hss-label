# Prépublication HSS Label

## Cloudflare Pages et indexation

- **Commande** · `npm run build`. Elle lance la génération CMS et prépare les médias autorisés avant Angular.
- **Sortie** · `dist/hss-label/browser`. Cette sortie statique inclut les fiches prérendues et une page 404 bilingue. Aucune exécution SSR n'est requise sur Pages.
- **Node** · 24.x, conformément à `package.json`. Vérifier la version effective dans le journal du build. Si nécessaire, définir `NODE_VERSION=24` dans les paramètres de build des deux environnements.
- **Indexation** · Le HTML des tests et previews conserve `noindex, nofollow`. Le build retire cette directive uniquement si Pages injecte `CF_PAGES=1` et `CF_PAGES_BRANCH=main` et si `HSS_ENABLE_INDEXING=1` a été défini **en Production** dans Pages. Laisser la variable absente en Preview et jusqu'à validation de la publication. Ne pas surcharger les variables système `CF_PAGES*`.
- **Administration** · /admin/ conserve la directive dans son HTML et `public/_headers` définit `X-Robots-Tag` pour /admin et /admin/*. Aucun `robots.txt` de blocage n'est nécessaire pour faire lire la directive.
- **Routes absentes** · Pages utilise le `404.html` racine pour les chemins inconnus. /beats/ fait partie de ces chemins. Tester une fiche publiée avec et sans barre oblique finale, /beats/, une fiche inconnue et un média manquant. Privilégier la vérification par requête HTTP avec en-têtes sur Pages.

[Variables de build Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Prévisualisations Pages et leur directive d’indexation](https://developers.cloudflare.com/pages/configuration/preview-deployments/) · [Routage et 404 Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)

### Synchronisation à faire lors de la publication

1. Vérifier la branche de production dans le tableau de bord Pages et la branche d'écriture dans `public/admin/config.yml`. Le backend Sveltia cible actuellement main. `scripts/prepare-site.mjs` utilise cette branche comme garde d'indexation. Si la branche retenue change, aligner les deux réglages.
2. Rapprocher les commits éditoriaux de la branche Sveltia des changements applicatifs examinés. Vérifier les fichiers sous content/ et les médias correspondants avant la fusion. Générer depuis ces sources, sans reprendre les différences locales des fichiers `cms-*.generated.ts`.
3. Valider la prévisualisation non indexable, les pages légales FR/EN, le parcours Sveltia et le contenu de l'artefact. Vérifier la présence de Freestyle 1 et contrôler les liens et lecteurs officiels sur le domaine retenu.
4. Publier le commit approuvé après accord. Activer `HSS_ENABLE_INDEXING=1` seulement dans l'environnement **Production**, puis vérifier le HTML et les en-têtes de l'accueil, d'une fiche, du domaine de preview et de /admin/. Cloudflare applique également son propre `X-Robots-Tag` aux previews.
5. Confirmer les droits d'utilisation du logo et de Ganker Storm comme police web. En cas de retrait d'un média déjà déployé, vérifier aussi les anciens déploiements encore accessibles et les éventuelles règles de cache du domaine.

## Médias et confidentialité

Sveltia enregistre les fichiers dans `public/media/uploads` avec des URL sous `/media/uploads/`. Angular prépare tout `/media/` à partir des références des contenus publics et de la liste explicite des ressources graphiques du site. Les chemins locaux historiques sous `/media/` restent compatibles. Les références incluent les portraits, galeries, miniatures, pochettes, extraits de sorties publiques à venir, logo, images ASBL et liens ou images Markdown locaux rendus sur les profils et sur l'ASBL. L'autorisation vaut pour un fichier référencé sur au moins une page publique. Utiliser `npm run build` pour régénérer la liste à chaque build.

- Un fichier inutilisé, retiré ou réservé à un brouillon reste sur disque dans son dossier source. Il est absent du nouvel artefact.
- Conserver les éléments réellement secrets ou sous embargo dans un stockage privé hors Git et hors de public/. Le statut Brouillon de Sveltia protège l'affichage, et le filtre protège le nouvel artefact. Les personnes ayant accès au dépôt ou à son historique, aux anciennes previews, aux anciens déploiements ou à un téléchargement antérieur peuvent toujours avoir accès à un fichier déjà distribué. Le retrait du prochain build n'efface pas ces copies.
- Une sortie publique à venir rend accessibles les extraits qui y sont renseignés. Vérifier également qu'aucun contenu public ne référence le même fichier par erreur.
- Les deux PNG d'origine de Dr Reikai restent conservés dans le dépôt. Le nouveau portrait WebP est la référence active. Le filtre permet de conserver les originaux hors de l'artefact sans les supprimer.

## Pages légales à valider

Les mentions légales et la politique de confidentialité sont rédigées en français et en anglais dans `src/app/core/legal-content.ts`. Les textes utilisent l’identité de High School Surgery ASBL et les coordonnées communiquées par HSS. Ils sont prêts à être soumis à la personne chargée de la validation juridique. Valider également les pratiques ci-dessous avant la publication et l’activation des mesures facultatives.

### Informations à confirmer par HSS

- Vérifier les identifiants légaux communiqués sur un extrait BCE à jour, l’usage du numéro de TVA et le suivi effectif de la boîte de contact pour les demandes RGPD. Confirmer l’éventuelle désignation d’un DPO si la situation de l’ASBL l’exige.
- Vérifier les réglages Cloudflare Pages sur le domaine public. Relever les journaux disponibles, leur accès et leur durée, les éventuels traceurs de sécurité, Web Analytics et les scripts ajoutés dans le tableau de bord. Confirmer l’accord Cloudflare applicable et ses sous-traitants.
- Confirmer l’accès à la boîte Gmail et les règles de conservation ou de suppression des demandes. Confirmer la provenance, la base légale, les autorisations et les critères de retrait des données éditoriales publiées, ainsi que les conditions d’accès à Sveltia, GitHub et au relais OAuth.
- Dans GA4, vérifier la durée utilisateur et événement, la réinitialisation à chaque activité, la mesure améliorée, les signaux Google, les destinations liées et les données visibles dans les rapports. Dans Meta, vérifier la réception des événements, la conservation, les usages du compte et les rôles contractuels, notamment la responsabilité conjointe si l’avenant Meta s’applique.
- Pour Cloudflare, Google et Meta, confirmer les entités destinataires, les pays, le fondement de chaque transfert et le moyen de communiquer les garanties. Vérifier les données effectivement reçues par HSS via les plateformes musicales et Too.fm, y compris dans leurs tableaux de bord.

[Code des sociétés et des associations, article 2:20](https://www.ejustice.just.fgov.be/eli/loi/2019/03/23/2019A40586/justel) · [Informations à mentionner sur un site professionnel en Belgique](https://news.economie.fgov.be/203681-informations-obligatoires-sur-le-site-web-de-votre-entreprise/) · [RGPD, articles 12 à 22](https://eur-lex.europa.eu/legal-content/FR/TXT/PDF/?uri=CELEX%3A32016R0679)

### Services observés dans le code

| Service | Comportement à décrire et à vérifier sur le domaine cible |
| --- | --- |
| Langue | Le choix FR/EN est conservé localement dans le navigateur sous `hss-language`. |
| Consentement | `hss-privacy-consent-v1` mémorise les catégories, le périmètre de la configuration et l’échéance. La durée par défaut est de 180 jours. Le dialogue est accessible depuis le pied de page et depuis la politique. |
| Cloudflare Pages | Héberge les pages statiques. Confirmer les journaux et les scripts ou fonctionnalités de mesure que Cloudflare pourrait ajouter au site. |
| Sveltia, GitHub, OAuth et unpkg | Réservés à l'administration. Le chargement de Sveltia est déclenché par l'accès à /admin/. |
| YouTube | Les miniatures des vidéos actuelles sont servies localement. Le lecteur `youtube-nocookie.com` est créé après l'action de lecture. Une miniature distante saisie dans le CMS n'est pas chargée par le composant. |
| Spotify et Apple Music | Les lecteurs intégrés sont créés à la sélection d'une plateforme. Les liens directs redirigent vers la plateforme. |
| Too.fm | Lien direct de pré-save ou d'écoute. Si l'option de pré-save intégré est activée, le cadre est créé sur demande. Confirmer les données de campagne que HSS reçoit réellement. |
| Lecteur HSS | Lit un MP3 hébergé avec le site quand l'utilisateur lance l'extrait. |

### Traceurs des lecteurs intégrés

Au commit `11356be`, les boutons ouvrent les cadres Spotify, Apple Music, YouTube et, si l’option est configurée, Too.fm. Les choix Statistiques et Marketing de HSS n’interviennent pas dans leur chargement. Le clic de lecture actuel ne fournit pas d’information préalable sur les éventuels traceurs facultatifs du fournisseur. Le domaine `youtube-nocookie.com` ne suffit pas à établir l’absence de tout traceur. Mesurer le réseau et le stockage de chaque lecteur sur le domaine cible, puis documenter le fournisseur, les finalités, les données et les durées. Si un lecteur utilise des traceurs non nécessaires, bloquer son chargement jusqu’à un choix explicite et informé pour ce service, avec un lien direct utilisable en cas de refus. [Cookies et autres traceurs, APD](https://www.autoriteprotectiondonnees.be/cookies-et-autres-traceurs) · [Mode de confidentialité YouTube](https://support.google.com/youtube/answer/171780?hl=fr)

## Activation de GA4 et Meta Pixel

Renseigner les variables de build dans l’environnement Cloudflare Pages voulu, après validation de la politique de confidentialité FR/EN. Les deux identifiants sont publics et propres aux comptes HSS. Les valeurs absentes ou invalides désactivent le service concerné. Les previews peuvent rester sans identifiants ou utiliser des propriétés de test dédiées.

| Variable | Valeur attendue |
| --- | --- |
| `HSS_GA4_MEASUREMENT_ID` | ID de mesure du flux Web GA4 HSS, au format `G-XXXXXXXXXX`. |
| `HSS_META_PIXEL_ID` | ID numérique du pixel Web HSS dans le Gestionnaire d’évènements Meta. |
| `HSS_ANALYTICS_PRIVACY_APPROVED` | `1` après validation et mise à jour des textes FR/EN. Toute autre valeur garde les deux services désactivés. |
| `HSS_CONSENT_DAYS` | Facultatif. Nombre entier de jours entre 1 et 365, 180 par défaut. Indiquer la durée retenue dans les deux versions de la politique. |

- **GA4** · Désactiver la mesure améliorée du flux Web, dont les pages vues automatiques sur changements d’historique. Le site émet un seul `page_view` par changement de page canonique et émet `artist_view`, `release_view`, `music_platform_click` et `presave_click` manuellement. Désactiver les signaux Google, la collecte de données fournies par les utilisateurs et les destinations publicitaires reliées au tag. Vérifier la conservation des données utilisateur/événement et l’option de réinitialisation à chaque activité. [Comptage manuel dans GA4](https://developers.google.com/analytics/devguides/collection/ga4/views?technology=websites) · [Conservation GA4](https://support.google.com/analytics/answer/7667196?hl=fr)
- **Meta** · Le pixel image émet `PageView`, `ViewContent`, `MusicPlatformClick` et `PresaveClick`. HSS ne transmet aucun identifiant publicitaire avec le pixel, ce qui limite l’attribution. Garder le rapprochement avancé et la configuration automatique désactivés dans le compte. Confirmer les durées de conservation des événements et des audiences selon les conditions et réglages Meta. [Pixel image Meta](https://developers.facebook.com/documentation/meta-pixel/advanced#install-the-pixel-using-an-img-tag)
- **Événements** · `platform` vaut `spotify`, `apple_music` ou `too_fm`. Les événements de pré-save indiquent `platform=too_fm` et `interaction=link` ou `embed`. Les fiches sont mesurées par type (`content_type=artist` ou `release`) et regroupées sous `/artistes/:slug` ou `/releases/:slug`. Les paramètres d’URL, fragments, slugs et liens sortants complets sont exclus des événements. Les clics mesurent des intentions. Aucun événement d’achat, d’écoute ou de confirmation de pré-save n’est émis.
- **Vérification du domaine** · Confirmer les rôles et destinataires, garanties de transfert, durées de conservation et coordonnées utiles dans les textes FR/EN. Dans un navigateur avec un profil vierge, ouvrir l’onglet Réseau avant de visiter le site. Tester le refus, puis chaque accord séparé, l’accord complet et le retrait via le pied de page. Vérifier également le trafic sur un chargement direct et sur les navigations Angular, avec contrôle dans GA4 DebugView et Meta Test Events sur des propriétés dédiées. [Checklist cookies de l’APD belge](https://www.autoriteprotectiondonnees.be/publications/checklist-cookies.pdf)

