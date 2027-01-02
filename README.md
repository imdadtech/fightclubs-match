FightClubs met en relation les clubs, entraîneurs, combattants et organisateurs de galas pour trouver le bon adversaire. Le site est en français, clair, vif et chaud, avec des repères de ring partout où ils servent le sens et jamais en décor.

## Documentation

- [Interclub : règle de proposition des mariages](docs/regles-mariage-interclub.md)

## Frontend

frontend/README.md

## Statistiques

[Firebase Analytics, export BigQuery et tableau de bord](dashboard/README.md) (déployé à part).

## Actualités

Le mur d'actualité s'affiche en tête de la page d'accueil, visible sans compte, et dans la section `/actualites` de l'espace club. Les clubs y publient directement ; l'équipe épingle, masque et rédige depuis
`/actualites/admin`. Ce droit se donne à un compte existant, uniquement en ligne de commande (dans `backend/`) :

```bash
npm run admin:set -- prenom@exemple.fr            # --revoke pour le retirer
# En production : DATABASE_URL="<chaîne Neon>" npm run admin:set -- …
```
