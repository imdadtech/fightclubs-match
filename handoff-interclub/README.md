# Interclub (sparrings) — handoff design → React

Objectif : reproduire **pixel perfect** la fonctionnalité « Interclub » : un club organisateur réunit les boxeurs de **plusieurs clubs** et valide des sparrings équilibrés. Mobile (390 px) et desktop (1280 px).
La spec fonctionnelle (« Spec · Interclub (sparrings) ») fait foi pour le comportement : règles de rapprochement, données, cas limites, critères d'acceptation. Ce dossier fait foi pour le rendu.

## Contenu
- `sources/` : 12 écrans HTML. Toutes les valeurs (px, couleurs, espacements) sont dans les attributs `style="..."` et le bloc `<style>`. Ignorer `<x-dc>`, `<helmet>`, `support.js` et le `<script type="text/x-dc">` (outillage du canvas, sans effet visuel).
- `screenshots/` : rendu de référence de chaque écran (PNG @2x), à comparer au rendu React.
- `tokens.css` : variables CSS (couleurs, polices, rayons, ombres), à utiliser à la place des hex en dur.

| Étape | Mobile (390×844) | Desktop (1280×880) |
| --- | --- | --- |
| Créer l'interclub | `InterclubCreer` | `InterclubCreerDesktop` |
| Boxeurs (un onglet par club) | `InterclubBoxeurs` | `InterclubBoxeursDesktop` |
| Ajouter un boxeur | `InterclubAjoutBoxeur` | `InterclubAjoutBoxeurDesktop` |
| Propositions de sparring | `InterclubPropositions` | `InterclubPropositionsDesktop` |
| Modifier un sparring (choisir un autre adversaire) | `InterclubModifier` | `InterclubModifierDesktop` |
| Programme des sparrings | `InterclubProgramme` | `InterclubProgrammeDesktop` |

Parcours : Créer → Boxeurs → (Ajouter un boxeur → Boxeurs) → Propositions → (Modifier un sparring → Propositions) → Programme.

## Règles de reproduction
1. Reprendre les valeurs numériques des sources telles quelles (tailles, paddings, gaps, line-height, rayons, bordures). Ne rien arrondir.
2. Remplacer les hex en dur par les variables de `tokens.css` (même valeur).
3. Polices : Archivo (titres, logo, graisse 800-900) et Hanken Grotesk (texte, 400-700) via Google Fonts.
4. Pas de bibliothèque UI : composants maison, CSS Modules ou le système de style déjà présent.
5. Les données (Lucas Dupont, Lyon Fight Academy, Marseille Boxing Club…) sont des exemples : elles viennent de l'API.

## Mise en page
- **Mobile** : logo, lien « ← retour » (libellé = écran précédent), titre h1 28 px + sous-titre, contenu qui défile (`overflow-y: auto`) entre l'en-tête et la barre d'action blanche en bas (bordure haute 1 px `--line`, boutons 52 px). Pas de barre d'onglets dans ces écrans (l'emplacement de l'entrée « Interclubs » en mobile reste à décider).
- **Desktop** : barre latérale de 260 px à **5 entrées** (Adversaires, **Interclubs**, Annonces, Notifications, Profil ; actif : fond `--red-tint`, texte `--red-deep`, 700) + contenu (padding 40 px 56 px, h1 44 px). Lien « ← retour » en haut du contenu.
- **Création et ajout** : carte de formulaire blanche, bordure 2 px `--ink`, rayon 28 px, ombre dure 6 px, padding 28 px ; création : carte flexible + colonne d'aide de 300 px ; ajout : carte de 760 px.
- **Tableaux desktop** : carte blanche rayon 20 px (ombre douce), `overflow: hidden` ; en-tête fond `--sunken`, libellés 12 px 700 majuscules `--ink-muted` ; lignes séparées par 1 px `--line` ; grilles CSS (voir les `grid-template-columns` des sources). Les tableaux **ne doivent jamais dépasser** la largeur du contenu : la colonne d'action reste visible.
- **Mobile** : les tableaux deviennent des cartes (rayon 20 px, ombre douce).

## Composants à factoriser
- **Chip** (choix, onglets de club) : hauteur min 44 px, pilule, 600 14 px (12 px dans les onglets mobiles à 3 clubs). Actif : fond et bordure `--ink`, texte `--canvas`, préfixe « ✓ » pour les choix. Inactif : fond blanc, bordure 2 px `--line-strong`.
- **Champ** (input / select / textarea) : hauteur min 48 px (textarea 80 px), rayon 12 px, bordure 2 px `--line-strong`, 500 16 px ; libellé 13 px 700 au-dessus (gap 6 px).
- **Boutons** : principal (fond `--red`, texte blanc, bordure 2 px `--ink`, ombre `4px 4px 0 0 --ink`, min 52 px), secondaire (fond blanc, sans ombre), de validation (fond `--success`, texte « ✓ Validé »). Dans une barre d'action, le principal prend l'espace restant ; les boutons non principaux ne passent jamais à la ligne.
- **Pastille** (`Pill`) : padding 3 px 10 px, pilule, 12 px 700. Catégories d'âge : Minime, Cadet(te) (`--tape-tint` / `--ink`), Junior (`--blue-tint` / `--blue`), Senior (`--red-tint` / `--red-deep`) ; autres variantes : très compatible (`--success-tint` / `--success`), à vérifier (`--tape-tint` / `--ink`), origine (`--sunken` / `--ink`).
- **Ligne de boxeur** (tableau desktop) : N°, nom en gras, prénom, pastille de catégorie, poids « 60 kg », combats, origine.
- **Carte de boxeur** (mobile) : numéro, « Prénom Nom » Archivo 800 17 px, pastille de catégorie, poids et combats à droite.
- **Paire de sparring** (propositions et programme) : deux boxeurs face à face, « VS » au centre (pastille `--ink` en propositions, texte en programme). Chaque boxeur : « Prénom Nom » en gras, **club**, poids, combats. Propositions : verdict + écarts (« Écart 1 kg · 0 combat ») + bouton Valider / ✓ Validé. Programme : numéro de sparring dans un rond `--ink` de 34-44 px.
- **Lien « Modifier »** (propositions) : texte `--red-deep` souligné, 13 px 700 sous le bouton Valider en desktop ; en mobile, à gauche du bouton Valider (zone min 44 px).
- **Liste de choix d'un adversaire** (écran Modifier) : bouton radio rond de 22 px (bordure 2 px `--ink` si choisi, avec un point `--red` de 10 px ; `--line-strong` sinon), puis boxeur, club, poids, combats, verdict + écarts, statut. Verdicts : très compatible, à vérifier, **hors seuils** (`--red-tint` / `--red-deep`). Statuts : sans adversaire, sparring actuel, déjà dans un sparring (ligne **désactivée**, opacité 0,5, non sélectionnable). Boutons : Annuler (secondaire) et Enregistrer (principal).
- **Bandeau « À vérifier par l'entraîneur »** : fond `--tape-tint`, bordure gauche 4 px `--tape`.
- **Bloc d'aide** (création desktop) : fond `--blue-tint`, bordure haute 4 px `--blue`, rayon 16 px.

## Comportements non visibles dans les maquettes
- Catégories d'âge : Minime, Cadet(te), Junior, Senior. Senior = 18 ans et plus, les trois autres sont sous 18 ans (bornes exactes à définir, voir la spec). Dans le formulaire, les 4 puces passent à la ligne si besoin.
- Clubs invités : plusieurs possibles ; un club FightClubs se choisit par recherche et charge ses combattants (origine « FightClubs »), un club hors FightClubs s'ajoute en saisie manuelle (la maquette n'en dessine pas le formulaire).
- Onglets de boxeurs : un par club participant, club organisateur en premier ; le compteur reflète le nombre de boxeurs.
- Propositions : calculées côté serveur selon la spec (clubs différents, même catégorie d'âge, écarts sous les seuils) ; valider un boxeur grise ses autres propositions ; « Voir le programme » n'affiche que les sparrings validés.
- Modifier : l'entraîneur peut remplacer l'adversaire d'une proposition, validée ou non ; un adversaire hors seuils est autorisé (avertissement dans le programme) ; un sparring modifié est marqué comme choix de l'entraîneur.
- Boxeurs sans adversaire : ligne de texte sous le tableau.
- Imprimer et Partager : actions du programme (format à décider dans la spec).
- Aucun état vide ni message d'erreur n'est dessiné : voir la spec ; proposer `--red-deep` pour les erreurs de champ.

## Écarts connus
- Poids **exact en kg** dans ces écrans, contrairement aux catégories de poids indicatives du reste de l'application : voulu.
- Le menu « Interclubs » n'existe que dans la barre latérale de ces écrans desktop ; les autres écrans desktop ne l'ont pas encore.
- La maquette mobile des propositions déborde de l'écran : c'est normal, la zone de contenu défile.

## Prompt conseillé pour Claude dans VS Code
> Lis la spec « Interclub (sparrings) », puis `README.md`, `tokens.css`, chaque fichier de `sources/` et chaque capture de `screenshots/`. Implémente la fonctionnalité Interclub en React, responsive mobile/desktop, en reprenant exactement les valeurs des sources. Factorise les composants listés dans le README. Ensuite lance l'app, fais une capture à 390 px et à 1280 px de chaque écran et corrige les écarts avec les PNG.
