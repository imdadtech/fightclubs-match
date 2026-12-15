# Interclub : règle de proposition des mariages

Ce document décrit comment FightClubs Match propose des mariages (sparrings) entre les boxeurs d'un interclub. Le code de référence est `backend/src/modules/interclub/interclub.matching.ts`.

La plateforme propose, **l'entraîneur décide** : le niveau technique n'est pas pris en compte.

## 1. Qui peut être marié

- Deux boxeurs de **clubs différents**.
- De la **même catégorie d'âge**, ou d'une catégorie voisine si l'écart d'âge toléré de l'interclub le permet (0 par défaut ; 1 = Cadet peut affronter Junior ou Minime ; 2 = deux catégories d'écart). Il se règle à la création et à la modification de l'interclub, sans afficher les catégories.

Ces deux conditions sont obligatoires, y compris pour un mariage choisi à la main (hors écart toléré).

Une **proposition automatique** exige en plus que les deux boxeurs soient de **même sexe**. L'entraîneur peut choisir à la main un mariage mixte : il est signalé « Sexe à vérifier ».

| Catégorie | Âge |
|---|---|
| Poussin(e) | moins de 11 ans |
| Benjamin(e) | 11 et 12 ans |
| Minime | 13 et 14 ans |
| Cadet(te) | 15 et 16 ans |
| Junior | 17 ans |
| Senior | 18 ans et plus |

Ces tranches sont provisoires (à confirmer avec la fédération). La catégorie n'est **jamais affichée** : elle est déduite de la date de naissance (combattant FightClubs) ou de l'âge saisi à l'ajout (boxeur saisi à la main), et sert uniquement au mariage.

Le sexe est choisi à l'ajout d'un boxeur ; il vient de la fiche pour un combattant FightClubs. Un boxeur saisi avant l'ajout de ce champ ne reçoit **aucune proposition automatique** tant que son sexe n'est pas renseigné. Tout mariage entre sexes différents ou inconnus est signalé « Sexe à vérifier », dans les propositions comme dans le programme.

## 2. Données comparées

- **Poids** : pour un combattant FightClubs, sa plus petite catégorie de poids au moment de la création de l'interclub. L'entraîneur peut l'ajuster (pesée).
- **Combats** : le total de ses combats, toutes disciplines confondues.
- Les boxeurs d'un club hors FightClubs sont saisis à la main.

## 3. Verdict d'un mariage

L'**écart de poids maximum** est choisi à la création de l'interclub (3 kg par défaut).

| Verdict | Écart de poids | Proposé automatiquement |
|---|---|---|
| ✓ Très compatible | au plus la moitié du maximum | oui |
| Compatible · à vérifier | au-dessus de la moitié, jusqu'au maximum | oui |
| Hors seuils | au-delà du maximum | non |

**Seul le poids détermine ce verdict.** Le nombre de combats n'exclut aucun mariage et ne change pas le verdict.

### Alerte « Écart d'expérience »

Elle s'ajoute au verdict quand un **débutant (5 combats ou moins)** rencontre un boxeur **expérimenté (15 combats ou plus)**. Elle apparaît dans les propositions, la liste des adversaires et le programme. Elle n'empêche rien : le mariage reste proposé et validable.

Exemples avec un maximum de 3 kg :

| Écart de poids | Combats de chacun | Résultat |
|---|---|---|
| 1 kg | 2 et 4 | Très compatible |
| 2 kg | 8 et 8 | À vérifier |
| 0 kg | 0 et 40 | Très compatible + alerte d'expérience |
| 0 kg | 20 et 40 | Très compatible |
| 4 kg | 8 et 8 | Hors seuils |

## 4. Comment les propositions sont construites

1. Toutes les paires autorisées et dans l'écart de poids maximum sont listées.
2. Elles sont classées par la somme « écart de poids en kg + écart de combats », la plus faible d'abord.
3. En suivant ce classement, chaque boxeur reçoit **au plus un** mariage proposé.
4. Un boxeur sans adversaire possible reste signalé comme non apparié.

Un boxeur peut donc recevoir un adversaire très différent en expérience s'il n'en reste pas d'autre, avec l'alerte « Écart d'expérience » s'il s'agit d'un débutant face à un boxeur expérimenté. L'entraîneur compare les nombres de combats avant de valider.

Au recalcul des propositions, les mariages **validés** ou **choisis par l'entraîneur** sont conservés. Les autres sont refaits.

## 5. Choix de l'entraîneur

- L'entraîneur peut ajouter ou remplacer un adversaire, **même hors seuils ou de l'autre sexe** ; un avertissement apparaît dans le programme.
- Il peut donner plusieurs adversaires à un même boxeur, mais le même duel ne peut pas exister deux fois.
- Dans la liste des adversaires possibles, ceux du même sexe viennent d'abord, puis ceux qui ont le moins de mariages, puis les écarts les plus faibles. Ceux déjà opposés au boxeur sont en fin de liste et ne sont pas sélectionnables.
