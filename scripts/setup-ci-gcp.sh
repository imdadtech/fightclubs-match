#!/usr/bin/env bash
# Mise en place, à lancer une fois : bucket du state Terraform et accès GitHub Actions → GCP.
# Relançable : ce qui existe déjà est conservé.
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT=fightclubs-match
NUMBER=604297494021
REGION=europe-west1
REPO=imdadtech/fightclubs-match
BUCKET="$PROJECT-tfstate"
SA="github-deploy@$PROJECT.iam.gserviceaccount.com"
POOL="projects/$NUMBER/locations/global/workloadIdentityPools/github"

# Valeurs reprises des fichiers locaux (non secrètes), vérifiées avant de rien créer.
FRONTEND_URL="$(sed -nE 's/^frontend_url[[:space:]]*=[[:space:]]*"(.*)".*/\1/p' backend/terraform.tfvars)"
MAIL_FROM="$(sed -nE 's/^MAIL_FROM=//p' "functions/.env.$PROJECT" | sed -E 's/^"(.*)"$/\1/')"
: "${FRONTEND_URL:?frontend_url absent de backend/terraform.tfvars}"
: "${MAIL_FROM:?MAIL_FROM absent de functions/.env.$PROJECT}"

gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project "$PROJECT"

# --- State Terraform (il contient des détails d'infrastructure : bucket privé et versionné)
gcloud storage buckets describe "gs://$BUCKET" >/dev/null 2>&1 ||
  gcloud storage buckets create "gs://$BUCKET" --project "$PROJECT" --location "$REGION" \
    --uniform-bucket-level-access --public-access-prevention
gcloud storage buckets update "gs://$BUCKET" --versioning

# Copie le state local, sans jamais écraser un state déjà présent dans le bucket.
STATE="gs://$BUCKET/backend/default.tfstate"
gcloud storage objects describe "$STATE" >/dev/null 2>&1 ||
  gcloud storage cp --if-generation-match=0 backend/terraform.tfstate "$STATE"

# --- Compte de service de déploiement
gcloud iam service-accounts describe "$SA" --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud iam service-accounts create github-deploy --project "$PROJECT" --display-name "Déploiement GitHub Actions"

for role in run.admin secretmanager.admin storage.admin resourcemanager.projectIamAdmin \
  serviceusage.serviceUsageAdmin artifactregistry.writer firebase.viewer firebasehosting.admin \
  cloudfunctions.admin cloudscheduler.admin; do
  # Un compte tout juste créé met quelques secondes à être visible par IAM : on réessaie.
  for essai in 1 2 3 4 5 6; do
    gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$SA" \
      --role "roles/$role" --condition=None >/dev/null && break
    [ "$essai" -lt 6 ] || exit 1
    sleep 10
  done
done

# Agir en tant que compte d'exécution (Cloud Run et functions) et compte App Engine, exigé par `firebase deploy`
# pour les functions ; sur ces deux comptes seulement.
for runtime in "$NUMBER-compute@developer.gserviceaccount.com" "$PROJECT@appspot.gserviceaccount.com"; do
  gcloud iam service-accounts add-iam-policy-binding "$runtime" \
    --project "$PROJECT" --member "serviceAccount:$SA" --role roles/iam.serviceAccountUser >/dev/null
done

# --- Workload Identity Federation : seul ce dépôt, sur main, peut obtenir un jeton
gcloud iam workload-identity-pools describe github --location global --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location global --project "$PROJECT"

gcloud iam workload-identity-pools providers describe fightclubs --workload-identity-pool github \
  --location global --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc fightclubs --workload-identity-pool github \
    --location global --project "$PROJECT" \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository" \
    --attribute-condition "assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'"

gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/$POOL/attribute.repository/$REPO" >/dev/null

# --- Variables GitHub
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --repo "$REPO" --body "$POOL/providers/fightclubs"
gh variable set GCP_SERVICE_ACCOUNT --repo "$REPO" --body "$SA"
gh variable set FRONTEND_URL --repo "$REPO" --body "$FRONTEND_URL"
gh variable set MAIL_FROM --repo "$REPO" --body "$MAIL_FROM"

echo "Terminé."
