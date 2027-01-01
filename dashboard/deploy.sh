#!/usr/bin/env bash
# Déploie le tableau de bord sur son propre service Cloud Run, indépendamment de l'application. Relançable.
# Usage : ALLOWED_EMAILS=a@exemple.fr,b@exemple.fr ./deploy.sh
# BQ_DATASET n'est utile que si le projet contient plusieurs jeux « analytics_… ».
set -euo pipefail
cd "$(dirname "$0")"

PROJECT=fightclubs-match
REGION=europe-west1
SERVICE=fightclubs-dashboard
SA="$SERVICE@$PROJECT.iam.gserviceaccount.com"

: "${ALLOWED_EMAILS:?ALLOWED_EMAILS manquant}"
# Clé web Firebase : publique, la même que celle du frontend.
API_KEY="$(sed -nE 's/^VITE_FIREBASE_API_KEY=//p' ../frontend/.env.production)"

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  bigquery.googleapis.com identitytoolkit.googleapis.com --project "$PROJECT"

# Compte de service dédié, en lecture seule sur BigQuery.
gcloud iam service-accounts describe "$SA" --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud iam service-accounts create "$SERVICE" --project "$PROJECT" --display-name "Tableau de bord statistiques"
for role in bigquery.jobUser bigquery.dataViewer; do
  # Un compte tout juste créé met quelques secondes à être visible par IAM : on réessaie.
  for essai in 1 2 3 4 5 6; do
    gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$SA" \
      --role "roles/$role" --condition=None >/dev/null && break
    [ "$essai" -lt 6 ] || exit 1
    sleep 10
  done
done

# La page est publique mais les données exigent une connexion Google d'une adresse autorisée.
# `^;^` : séparateur « ; », les adresses contenant des virgules.
gcloud run deploy "$SERVICE" --source . --project "$PROJECT" --region "$REGION" --service-account "$SA" \
  --allow-unauthenticated --max-instances 1 \
  --set-env-vars "^;^GOOGLE_CLOUD_PROJECT=$PROJECT;BQ_DATASET=${BQ_DATASET:-};ALLOWED_EMAILS=$ALLOWED_EMAILS;FIREBASE_API_KEY=$API_KEY;FIREBASE_AUTH_DOMAIN=$PROJECT.firebaseapp.com"
