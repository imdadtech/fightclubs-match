# Statistiques : Firebase Analytics → BigQuery → tableau de bord

Le frontend envoie les événements à Firebase Analytics (après consentement), Google les exporte chaque jour dans
BigQuery, et ce service les lit. Il se déploie à part de l'application.

## Mise en place (une fois)

1. **Analytics** : console Firebase → Paramètres du projet → Intégrations → Google Analytics → activer.
2. **ID de mesure** : Paramètres du projet → app web → `G-…`, à mettre dans `VITE_FIREBASE_MEASUREMENT_ID`
   (`frontend/.env.production`). Vide : aucune mesure, aucun bandeau.
3. **Désactiver la « Mesure améliorée »**, avant toute mise en ligne : voir [ci-dessous](#désactiver-la-mesure-améliorée).
4. **Export BigQuery** : console Firebase → Paramètres → Intégrations → BigQuery → associer, Analytics coché,
   région **UE**, export **quotidien**. La région ne se change plus ensuite. Le jeu de données `analytics_<ID>`
   apparaît sous 24 h environ.
   Le tableau de bord le trouve tout seul.
5. **Connexion Google** : console Firebase → Authentication → Sign-in method → activer Google.
6. Déployer : `ALLOWED_EMAILS=… ./deploy.sh` (possible avant l'arrivée du premier export)
7. Authentication → Settings → Domaines autorisés → ajouter le domaine Cloud Run affiché par le déploiement.

## Désactiver la « Mesure améliorée »

**Pourquoi.** Cette option fait envoyer des événements par Google, en plus de ceux du code :

- ces envois ne passent pas par le nettoyage des adresses et peuvent transmettre le lien à usage unique d'un
  combattant (`/combattant/<jeton>`) à Google, puis à BigQuery ;
- l'application change d'écran sans recharger la page : Google compte alors une page vue en plus de la nôtre.

**Comment.** [analytics.google.com](https://analytics.google.com) → propriété liée à `fightclubs-match` →
**Administration** → **Collecte et modification des données** → **Flux de données** → flux web de l'application →
désactiver **Mesure améliorée**.

**Vérifier** (après la mise en ligne). Accepter le bandeau, changer d'écran, puis ouvrir le rapport **Temps réel** :
une seule `page_view` par écran, aucun `scroll` ni `form_start`.

## En local

```bash
npm install
cp .env.example .env            # à compléter
gcloud auth application-default login
npm run dev                     # http://localhost:8080
```

Ajouter un événement : une ligne dans `frontend/src/lib/analyticsEvents.ts` ; il apparaît dans le tableau
« Événements » sans autre changement.
