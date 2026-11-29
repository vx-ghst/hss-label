# HighSchool Surgery · Prototype J1

Pour préparer le déploiement Cloudflare Pages, consulter le [guide de prépublication](PREPUBLICATION.md).

Accueil du label, fiches artistes, pages ASBL et légales, et boutique d’instrumentales BeatStars intégrée à l’accueil.

## Installer et lancer dans VS Code

Installer Node.js 24 avec npm, puis ouvrir le dossier qui contient `angular.json` dans VS Code. L’extension Angular Language Service est proposée dans le workspace.

```sh
npm ci
npm start
```

Ouvrir [http://localhost:4200](http://localhost:4200). Le serveur de développement recharge les fichiers modifiés. Dans un second terminal du même dossier :

```sh
npm test -- --watch=false
npm run build
```

Le build écrit les pages statiques dans `dist/hss-label/browser/`. Pour prévisualiser exactement ce dossier avec Python 3 (facultatif) :

```sh
python -m http.server 8080 --directory dist/hss-label/browser
```

Ouvrir [http://localhost:8080](http://localhost:8080) puis essayer directement [une fiche artiste](http://localhost:8080/artistes/atlas-gris/). Le serveur de prévisualisation sert des fichiers statiques. Aucun processus Angular SSR n’est requis pour les servir.

## Suivre le code

| Fichier                        | Rôle                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `src/app/app.html` et `app.ts` | En-tête fixe, menu mobile, outlet Angular et pied de page communs.                 |
| `src/app/home/home.html`       | Structure et ancres des six sections.                                              |
| `src/app/home/home.ts`         | Signal de section active, IntersectionObserver et commandes du carrousel artistes. |
| `src/app/home/home.scss`       | Grilles, défilement horizontal natif et snap vertical de proximité sur bureau.     |
| `src/app/core/content.ts`      | Données fictives et réglages des liens externes. Relations par slug.               |
| `src/app/pages/`               | Composants standalone pour les pages secondaires.                                  |
| `src/app/app.routes.ts`        | Routes chargées à la demande et titres des pages.                                  |
| `src/app/app.routes.server.ts` | Slugs artistes transmis à Angular au build pour générer les fichiers HTML.         |
| `src/styles.scss`              | Palette, typographie, focus et styles partagés.                                    |

Angular pré-rend le HTML avec `outputMode: "static"`. Dans le navigateur, l’hydratation active les interactions et les appels liés au DOM démarrent après le rendu. Le carrousel s’appuie sur le défilement natif pour le swipe et sur des boutons et les flèches clavier pour changer d’artiste. Sur mobile, la page défile librement à la verticale. Les événements publiés apparaissent jusqu’à leur heure de début. Le navigateur actualise la liste après l’hydratation puis à chaque début d’événement. Une reconstruction actualise aussi les fichiers HTML statiques.

## Vérifier le prototype

- Naviguer avec les points, les flèches et le menu. Tester aussi `/#artists` et le retour à l’accueil depuis une fiche.
- Sur mobile, vérifier l’ouverture du menu, le scroll vertical et le balayage horizontal de la section Artists.
- Au clavier, parcourir les contrôles avec Tab, puis utiliser les flèches gauche/droite quand le carrousel a le focus.
- Ouvrir directement `/asbl/`, `/beats/` (redirection vers le Beatstore) et chaque fiche artiste depuis le build statique.

## Périmètre

Les sorties musicales et les événements proviennent des collections Sveltia **Sorties** et **Événements**.

Dans Sveltia, **Réglages → Site → BeatStars** contient l’URL de la Pro Page et l’identifiant numérique `storeId` du Blaze Player. Les options de la section **Beatstore** règlent sa visibilité et son entrée de menu. Après accord pour BeatStars, le lecteur affiche automatiquement le catalogue lorsque le Beatstore devient visible. Le lien vers la Pro Page fonctionne indépendamment du lecteur. Shopify reste réglable dans **Shopify / MERCH**.

Sveltia gère les entrées structurées. Les composants Angular et le SCSS définissent la mise en page, et le build prérend les pages publiques.

### Publier une sortie

Dans **Sorties**, ajoutez la date, les artistes publiés et, si disponible, la pochette officielle. Passez la publication éditoriale à **Publié** pour rendre la fiche accessible. **Mise en avant** contrôle sa présence sur l’accueil. L’ordre manuel est croissant, puis les dates sont triées de la plus récente à la plus ancienne à ordre égal.

- **À venir** affiche le lien de pré-save Too.fm et les éventuels extraits MP3 sous `/media/`. L’option **Proposer le pré-save intégré** affiche la page Too.fm sur demande. Le lien direct reste disponible.
- **Disponible** affiche le lien d’écoute Too.fm et les lecteurs des plateformes renseignées. Utilisez les liens directs des titres ou albums sur `open.spotify.com` et `music.apple.com`.

La date et la disponibilité se règlent séparément. Enregistrez le nouvel état dans Sveltia, puis publiez un nouveau build. `npm run build` régénère les données et prérend les fiches `/releases/:slug`. Une sortie encore publiée conserve sa fiche et ses liens depuis les artistes après sa désactivation de l’accueil.

## Crédits du prototype

Les photos de scène illustrent des profils fictifs.

- [Steven Erixon](https://unsplash.com/photos/a-silhouette-of-a-man-singing-into-a-microphone-IzwvpT7gGgU)
- [Ivaldo Hadi](https://unsplash.com/photos/a-black-and-white-photo-of-a-person-singing-into-a-microphone-9JfZAIwZYaY)
- [Porus Nagare](https://unsplash.com/photos/silhouette-of-a-singer-performing-on-stage-UG8ThdtTTRA)
- Police Barlow Condensed sous SIL Open Font License. Licence incluse dans `public/media/`.
