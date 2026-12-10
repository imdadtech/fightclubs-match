# State partagé entre la CI et les postes de développement. Bucket créé par scripts/setup-ci-gcp.sh.
terraform {
  backend "gcs" {
    bucket = "fightclubs-match-tfstate"
    prefix = "backend"
  }
}
