module "cloud_run" {
  source  = "GoogleCloudPlatform/cloud-run/google"
  # Locked to 0.20, allows minor updates – check for latest version
  version = "~> 0.34"

  # Required variables
  service_name           = "<SERVICE NAME>"
  project_id             = var.project_id
  location               = "<LOCATION>"
  image                  = "gcr.io/cloudrun/hello"
}
