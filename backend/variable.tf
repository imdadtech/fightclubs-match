
variable "image_tag" {
  description = "Tag de l'image backend dans Artifact Registry"
  type        = string
  default     = "latest"
}

variable "frontend_url" {
  description = "URL publique du frontend (origine CORS autorisée)"
  type        = string
}

variable "project_id" {
  description = "The GCP project ID"
  type        = string
  default     = "fightclubs-match"
}

variable "region" {
  description = "The GCP region"
  type        = string
  default     = "europe-west1"
}

variable "mail_from" {
  description = "Expéditeur des e-mails d'annonce, ex. « FightClubs <annonces@exemple.fr> » (vide : e-mails désactivés)"
  type        = string
  default     = ""
}

variable "credits_enabled" {
  description = "Feature flag des crédits : « true » pour les activer (sinon, déblocages gratuits et module masqué)"
  type        = string
  default     = "false"
}
