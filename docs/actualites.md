# Actualités : droit administrateur

Le mur d'actualité s'affiche sur la page d'accueil et dans la section `/actualites` de l'espace club. Les clubs y
publient directement. L'équipe FightClubs dispose en plus de `/actualites/admin` (bouton « Administration ») pour :

- voir toutes les informations, masquées comprises ;
- épingler une information à la une, ou la masquer au public ;
- rédiger au nom de FightClubs, puis modifier ou supprimer ces articles-là.

Ce droit (`User.isAdmin`) ne s'attribue pas depuis le site. Il se donne à un compte **déjà inscrit**, avec l'une des
méthodes ci-dessous. Les adresses sont enregistrées en minuscules.

## En production (base Neon)

Prérequis : le module est déployé (la migration crée la colonne `isAdmin`) et le compte est inscrit sur le site.

### Éditeur SQL de Neon (recommandé)

1. Sur [console.neon.tech](https://console.neon.tech), ouvrir le projet, puis **SQL Editor**.
2. Vérifier que la branche et la base sélectionnées sont celles de la production.
3. Exécuter :

```sql
UPDATE "User" SET "isAdmin" = true
WHERE email = 'prenom@exemple.fr'
RETURNING email, "isAdmin";
```

Une ligne renvoyée : c'est fait. Aucune ligne : l'adresse ne correspond à aucun compte.

Pour retirer le droit, remplacer `true` par `false`. Pour lister les administrateurs :

```sql
SELECT email FROM "User" WHERE "isAdmin";
```

### Script, depuis son poste

Sur `main` à jour, dans `backend/` :

```bash
npm install
DATABASE_URL='<chaîne de connexion Neon>' npm run admin:set -- prenom@exemple.fr            # --revoke pour retirer
```

La chaîne se copie depuis le bouton **Connect** de la console Neon. Elle contient le mot de passe de la base : ne pas
la mettre dans un fichier commité ni dans un message. La commande reste aussi dans l'historique du terminal.

## En local

Avec la base de développement démarrée (`npm run db:up`), dans `backend/` :

```bash
npm run admin:set -- prenom@exemple.fr
```

## Vérifier

Recharger le site, sans se reconnecter : le bouton « Administration » apparaît en haut des actualités.
