locals {
  image = "${var.region}-docker.pkg.dev/${var.project_id}/fightclubs/backend:${var.image_tag}"

  # Valeurs sensibles : stockées dans Secret Manager, jamais dans ce fichier ni dans le state.
  secrets = ["DATABASE_URL", "DIRECT_URL", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"]
}

data "google_project" "this" {
  project_id = var.project_id
}

resource "google_project_service" "apis" {
  for_each           = toset(["run.googleapis.com", "secretmanager.googleapis.com", "storage.googleapis.com"])
  project            = var.project_id
  service            = each.key
  disable_on_destroy = false
}

# Conteneurs de secrets uniquement ; les versions (valeurs) sont ajoutées à la main :
#   printf '%s' "$VALEUR" | gcloud secrets versions add NOM --data-file=- --project fightclubs-match
resource "google_secret_manager_secret" "app" {
  for_each  = toset(local.secrets)
  project   = var.project_id
  secret_id = each.key

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

# Le service Cloud Run tourne avec le compte de service Compute par défaut.
resource "google_secret_manager_secret_iam_member" "runtime" {
  for_each  = google_secret_manager_secret.app
  project   = var.project_id
  secret_id = each.value.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${data.google_project.this.number}-compute@developer.gserviceaccount.com"
}

# Clé API Resend de la fonction Firebase `fighterUpdateReminder` (rappels e-mail, voir functions/). Hors de `local.secrets`
# (injectée à part dans l'API pour les e-mails d'annonce). Conteneur seul ; la valeur s'ajoute à la main (jamais dans le state) :
#   printf '%s' "$CLE_RESEND" | gcloud secrets versions add RESEND_API_KEY --data-file=- --project fightclubs-match
resource "google_secret_manager_secret" "resend_api_key" {
  project   = var.project_id
  secret_id = "RESEND_API_KEY"

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

# Les fonctions Firebase (2e génération) tournent avec le compte de service Compute par défaut.
# `DATABASE_URL`, lui aussi lu par la fonction, est déjà couvert par `google_secret_manager_secret_iam_member.runtime`.
resource "google_secret_manager_secret_iam_member" "resend_api_key_function" {
  project   = var.project_id
  secret_id = google_secret_manager_secret.resend_api_key.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${data.google_project.this.number}-compute@developer.gserviceaccount.com"
}

# Notifications push : le service utilise ses Application Default Credentials (pas de clé JSON en prod).
resource "google_project_iam_member" "fcm" {
  project = var.project_id
  role    = "roles/firebasecloudmessaging.admin"
  member  = "serviceAccount:${data.google_project.this.number}-compute@developer.gserviceaccount.com"
}

# Affiches des événements publiés par les clubs. Bucket privé : seule l'API (compte de service de Cloud Run) lit et
# écrit les fichiers, et les sert elle-même (`GET /events/:id/poster`), ce qui lui permet de ne plus servir l'affiche
# d'un événement passé.
resource "google_storage_bucket" "posters" {
  project  = var.project_id
  name     = "${var.project_id}-event-posters"
  location = var.region

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  # Refuse `terraform destroy` tant que le bucket contient des affiches.
  force_destroy = false

  depends_on = [google_project_service.apis]
}

resource "google_storage_bucket_iam_member" "posters_runtime" {
  bucket = google_storage_bucket.posters.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${data.google_project.this.number}-compute@developer.gserviceaccount.com"
}

module "cloud_run" {
  source  = "GoogleCloudPlatform/cloud-run/google"
  version = "~> 0.34"

  service_name = "fightclubs-api"
  project_id   = var.project_id
  location     = var.region
  image        = local.image

  # Cloud Run injecte PORT=8080 ; l'API lit process.env.PORT.
  ports = {
    name = "http1"
    port = 8080
  }

  env_vars = [
    { name = "NODE_ENV", value = "production" },
    { name = "LOG_LEVEL", value = "info" },
    { name = "FRONTEND_URL", value = var.frontend_url },
    { name = "POSTER_BUCKET", value = google_storage_bucket.posters.name },
    { name = "MAIL_FROM", value = var.mail_from },
    { name = "CREDITS_ENABLED", value = var.credits_enabled },
  ]

  env_secret_vars = concat(
    [
      for name in local.secrets : {
        name = name
        value_from = [{
          secret_key_ref = {
            key  = "latest"
            name = google_secret_manager_secret.app[name].secret_id
          }
        }]
      }
    ],
    # Clé Resend (e-mails d'annonce), partagée avec la fonction de rappel.
    [{
      name = "RESEND_API_KEY"
      value_from = [{
        secret_key_ref = {
          key  = "latest"
          name = google_secret_manager_secret.resend_api_key.secret_id
        }
      }]
    }]
  )

  # Une instance reste toujours active (minScale 1) : pas de démarrage à froid, facturée en continu.
  # Surcharger la variable remplace toute la map : on remet les annotations par défaut du module.
  template_annotations = {
    "run.googleapis.com/client-name"   = "terraform"
    "generated-by"                     = "terraform"
    "autoscaling.knative.dev/maxScale" = "2"
    "autoscaling.knative.dev/minScale" = "1"
  }

  # API publique : l'authentification est gérée par l'application (sessions).
  members = ["allUsers"]

  depends_on = [
    google_project_service.apis,
    google_secret_manager_secret_iam_member.runtime,
    google_project_iam_member.fcm,
    google_storage_bucket_iam_member.posters_runtime,
  ]
}

# API aussi accessible sur son propre domaine (le front continue de passer par `/api`, sur son origine).
# Créer ce rattachement exige d'être propriétaire de fightclubs.fr (Search Console) ; la CI, qui ne l'est pas, ne fait
# que le lire. DNS : CNAME `api` vers ghs.googlehosted.com. Le certificat TLS est géré par Google.
resource "google_cloud_run_domain_mapping" "api" {
  project  = var.project_id
  location = var.region
  name     = "api.fightclubs.fr"

  metadata {
    namespace = var.project_id
  }

  spec {
    route_name = module.cloud_run.service_name
  }

  # Rattachement créé hors Terraform puis importé (imports.tf) : ces options, non renvoyées par l'API,
  # forceraient sinon son remplacement.
  lifecycle {
    ignore_changes = [spec[0].certificate_mode, spec[0].force_override]
  }
}

output "service_url" {
  value = module.cloud_run.service_url
}

output "posters_bucket" {
  value = google_storage_bucket.posters.name
}
