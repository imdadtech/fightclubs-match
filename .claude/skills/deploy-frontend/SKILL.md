---
name: deploy-frontend
description: Génère un nouveau build du frontend FightClubs Match et le déploie sur Firebase Hosting (projet fightclubs-match). À utiliser quand l'utilisateur demande de déployer, mettre en ligne ou publier le frontend.
disable-model-invocation: true
---

# Déployer le frontend sur Firebase Hosting

Projet Firebase : `fightclubs-match` (config dans `frontend/firebase.json` et `frontend/.firebaserc`, dossier publié : `frontend/dist`, rewrite SPA vers `index.html`).

1. Build de production (échoue si `tsc` ou `vite` échoue : dans ce cas, arrêter et montrer l'erreur) :
   ```
   cd frontend && npm run build
   ```
2. Déploiement :
   ```
   cd frontend && firebase deploy --only hosting --project fightclubs-match
   ```
3. Donner à l'utilisateur l'URL : https://fightclubs-match.web.app

Si `firebase` demande une connexion (« Authentication Error »), dire à l'utilisateur de lancer `firebase login` ; ne pas le faire à sa place.
