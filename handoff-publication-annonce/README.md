# Publication d'annonce — handoff design → React

Objectif : reproduire **pixel perfect** le parcours « Publier une annonce » : un club publie une annonce (il cherche un adversaire ou propose un combat), la suit, reçoit des réponses, puis la clôture. Mobile (390 px) et desktop (1280 px).
Ce dossier fait foi pour le rendu. Le comportement (ciblage des clubs compatibles, notifications, contact débloqué) suit les décisions produit : pas de fil public, annonces ciblées dans l'onglet Notifications des clubs, pas de messagerie interne, France uniquement.

## Contenu
- `sources/` : 10 écrans HTML. Toutes les valeurs (px, couleurs, espacements) sont dans les attributs `style="..."` et le bloc `<style>`. Ignorer `<x-dc>`, `<helmet>`, `support.js` et le `<script type="text/x-dc">` (outillage du canvas).
- `screenshots/` : rendu de référence (PNG @2x). `Annonce.png` fait 390×1080 (formulaire long) ; les autres écrans mobiles font 390×844 et les desktop 1280×880.
- `tokens.css` : variables CSS (couleurs, polices, rayons, ombres), à utiliser à la place des hex en dur.

| Étape | Mobile | Desktop |
| --- | --- | --- |
| Mes annonces (liste, entrée du menu « Annonces ») | `AnnoncesListe` | `AnnoncesListeDesktop` |
| Nouvelle annonce (formulaire) | `Annonce` | `AnnonceDesktop` |
| Annonce publiée (confirmation) | `AnnoncePubliee` | `AnnoncePublieeDesktop` |
| Mon annonce (détail et réponses reçues) | `AnnonceDetail` | `AnnonceDetailDesktop` |
| Clôturer l'annonce | `AnnonceCloture` | `AnnonceClotureDesktop` |

Parcours : Mes annonces → Nouvelle annonce → Annonce publiée → Mon annonce → (Modifier → Nouvelle annonce préremplie) ou (Clôturer → Mes annonces) ; sur une réponse : Accepter → écran « Contact débloqué » (déjà dans le canvas), Décliner → Mes annonces, Voir la fiche → Fiche adversaire.

## Règles de reproduction
1. Reprendre les valeurs numériques des sources telles quelles. Ne rien arrondir.
2. Remplacer les hex en dur par les variables de `tokens.css`.
3. Polices : Archivo (titres, logo, 800-900) et Hanken Grotesk (texte, 400-700) via Google Fonts.
4. Pas de bibliothèque UI : composants maison ou le système de style déjà présent.
5. Les données (Yanis M., Lyon Fight Academy…) sont des exemples : elles viennent de l'API.

## Mise en page
- **Mobile** : logo, lien « ← retour » (libellé = écran précédent), titre h1 26-30 px, contenu qui défile (`overflow-y: auto`), barre d'action blanche en bas (bordure haute 1 px `--line`, boutons 52 px, le principal prend l'espace restant). Le menu « Annonces » de la barre basse des autres écrans pointe désormais vers « Mes annonces ».
- **Desktop** : barre latérale 260 px (Adversaires, Interclubs, Annonces, Notifications, Profil) + contenu (padding 40 px 56 px, h1 44 px ; 38 px sur « Mon annonce » pour tenir sur une ligne avec les deux boutons).
- **Mes annonces** : onglets Actives / Clôturées (pilules 44 px). Desktop : tableau (carte blanche rayon 20 px, en-tête `--sunken`), colonnes `1fr 170px 200px 150px 70px`. Mobile : cartes cliquables (rayon 20 px) avec pastilles, titre Archivo 800 16 px, discipline · date · lieu, ligne de réponses (bleue `--blue` s'il y a des nouvelles). Une annonce clôturée est à opacité 0,75.
- **Annonce publiée** : rond de succès 72 px (88 px desktop) fond `--success`, bordure 2 px `--ink`, ombre dure 4 px, coche blanche ; carte récapitulative (desktop : bordure 2 px `--ink`, rayon 28 px, ombre 6 px, largeur 560 px) ; bloc « Et maintenant ? » fond `--blue-tint`, bordure haute 4 px `--blue`.
- **Mon annonce** : pastilles de statut, titre, « Publiée le … · envoyée à N clubs », récapitulatif (mobile : lignes libellé/valeur ; desktop : grille de 4 colonnes), puis « Réponses reçues · N ». Desktop : tableau `1.1fr 1.2fr 190px 220px` (club, combattant proposé, compatibilité, actions). Mobile : une carte par réponse.
- **Clôturer** : trois choix radio (cartes de 64 px min, bordure 2 px `--ink` si choisi, `--line` sinon, rond 22 px avec point `--red` de 10 px) + bandeau d'avertissement `--tape-tint`. Desktop : carte de 640 px.

## Composants à factoriser
- **Pastille de statut** (`Pill`) : padding 3 px 10 px, pilule, 12 px 700. Urgente (`--red-tint` / `--red-deep`), Active (`--success-tint` / `--success`), Clôturée et Déclinée (`--sunken` / `--ink-muted`), Nouvelle (`--blue-tint` / `--blue`), Très compatible (`--success-tint` / `--success`), Compatible · à vérifier (`--tape-tint` / `--ink`).
- **Carte d'annonce** (mobile) et **ligne d'annonce** (desktop).
- **Carte de réponse** (mobile) et **ligne de réponse** (desktop) : club, combattant proposé · catégorie, combats · V · D, compatibilité, actions Accepter (principal, 40-44 px) et Décliner (secondaire) ; réponse déjà traitée : texte « Déclinée · hier », opacité 0,75, sans boutons.
- **Choix radio** avec description (écran Clôturer).
- **Chip, Champ, Boutons, Bandeaux** : identiques au reste de l'application (voir `tokens.css` et les écrans Interclub).

## Comportements non visibles dans les maquettes
- Une annonce est **urgente** si la date du combat est dans moins de 3 semaines (bandeau dans le formulaire, pastille « Urgente » ensuite).
- À la publication, l'annonce est envoyée aux clubs compatibles (le compteur « 14 clubs » vient du serveur) et apparaît dans leur onglet Notifications.
- Le bouton « Modifier » ouvre le formulaire « Nouvelle annonce » prérempli (titre à remplacer par « Modifier l'annonce », bouton « Enregistrer »). Les clubs déjà notifiés reçoivent la mise à jour.
- Accepter une réponse débloque le contact (e-mail, téléphone, WhatsApp) et passe l'annonce en « adversaire trouvé » ; les autres réponses en attente sont déclinées automatiquement.
- Clôturer : raisons proposées (adversaire trouvé, combat annulé, autre) ; les clubs qui ont répondu sont prévenus, les réponses en attente sont déclinées. Une annonce clôturée passe dans l'onglet Clôturées.
- Une annonce expire automatiquement le jour du combat.
- Aucun état vide (« Aucune annonce »), message d'erreur ni confirmation de suppression n'est dessiné.

## Écarts connus
- L'onglet « Mes annonces » de l'écran Notifications existe encore comme onglet : à relier à « Mes annonces ».
- Le détail mobile dépasse l'écran : la zone de contenu défile.
- Pas d'écran « Modifier l'annonce » dédié (réutilise le formulaire).
- Pas de maquette pour une annonce de type « Je propose un combat » côté réponses.

## Prompt conseillé pour Claude dans VS Code
> Lis `README.md`, `tokens.css`, chaque fichier de `sources/` et chaque capture de `screenshots/`. Implémente le parcours de publication d'annonce en React, responsive mobile/desktop, en reprenant exactement les valeurs des sources. Factorise les composants listés dans le README. Ensuite lance l'app, fais une capture à 390 px et à 1280 px de chaque écran et corrige les écarts avec les PNG.
