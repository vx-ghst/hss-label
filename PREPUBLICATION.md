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

Les quatre documents peuvent être complétés indépendamment dans `src/app/core/legal-content.ts`. Les rubriques utilisent du Markdown. Le site indique actuellement que les textes sont en cours de validation. **La publication reste bloquée jusqu'à validation des textes.**

### Informations à demander à l'ASBL

- Dénomination légale complète, forme juridique, adresse du siège, numéro BCE, informations de registre et de TVA si applicables, et coordonnées de contact à publier.
- Identité et qualité de la personne ou de l'entité responsable de la publication, coordonnées à publier, identités du prestataire d'hébergement et du responsable du traitement à confirmer.
- Pour les données reçues via les contacts, les services d'écoute ou les pré-saves, préciser ce que HSS reçoit effectivement, les finalités, la base applicable, les destinataires, les durées de conservation, les éventuels transferts et garanties, ainsi que le point de contact pour les droits et le recours auprès de l'autorité compétente. Indiquer le DPO si applicable.
- Confirmer les réglages Cloudflare, journaux et mesure d'audience comprise, ainsi que les conditions de traitement et de publication des contenus via Sveltia, GitHub et le service OAuth. Faire valider les versions FR et EN par la personne habilitée.

[Informations à mentionner sur un site professionnel en Belgique](https://news.economie.fgov.be/203681-informations-obligatoires-sur-le-site-web-de-votre-entreprise/) · [RGPD, article 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=fr)

### Services observés dans le code

| Service | Comportement à décrire et à vérifier sur le domaine cible |
| --- | --- |
| Langue | Le choix FR/EN est conservé localement dans le navigateur sous `hss-language`. |
| Cloudflare Pages | Héberge les pages statiques. Confirmer les journaux, fonctionnalités de performance et scripts éventuellement ajoutés dans le tableau de bord. Aucun SDK de mesure d'audience n'a été trouvé dans l'application. |
| Sveltia, GitHub, OAuth et unpkg | Réservés à l'administration. Le chargement de Sveltia est déclenché par l'accès à /admin/. |
| YouTube | Les miniatures des vidéos actuelles sont servies localement. Le lecteur `youtube-nocookie.com` est créé après l'action de lecture. Une miniature distante saisie dans le CMS n'est pas chargée par le composant. |
| Spotify et Apple Music | Les lecteurs intégrés sont créés à la sélection d'une plateforme. Les liens directs redirigent vers la plateforme. |
| Too.fm | Lien direct de pré-save ou d'écoute. Si l'option de pré-save intégré est activée, le cadre est créé sur demande. Confirmer les données de campagne que HSS reçoit réellement. |
| Lecteur HSS | Lit un MP3 hébergé avec le site quand l'utilisateur lance l'extrait. |

