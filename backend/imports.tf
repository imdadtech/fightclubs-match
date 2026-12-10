import {
  to = google_secret_manager_secret.app["DATABASE_URL"]
  id = "projects/fightclubs-match/secrets/DATABASE_URL"
}

import {
  to = google_secret_manager_secret.app["DIRECT_URL"]
  id = "projects/fightclubs-match/secrets/DIRECT_URL"
}

import {
  to = google_secret_manager_secret.app["STRIPE_SECRET_KEY"]
  id = "projects/fightclubs-match/secrets/STRIPE_SECRET_KEY"
}


import {
  to = google_cloud_run_domain_mapping.api
  id = "locations/europe-west1/namespaces/fightclubs-match/domainmappings/api.fightclubs.fr"
}
