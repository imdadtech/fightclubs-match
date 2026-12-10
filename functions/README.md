# Fonctions Firebase

## `fighterUpdateReminder`

Envoie aux clubs un e-mail de rappel pour mettre à jour leurs combattants, le 1er de chaque mois impair (janvier, mars, mai…) à 9 h (Paris). Destinataires : les comptes (`User.email`) des clubs ayant au moins un combattant actif. Un e-mail par compte ; un échec n'arrête pas les autres.

Lit la base directement (`pg`), sans passer par l'API. Envoi via [Resend](https://resend.com) (domaine d'expédition à vérifier chez eux).

### Déploiement

```sh
# Le conteneur du secret est géré par Terraform (backend/backend.tf : `terraform apply`) ; on y ajoute la valeur une fois.
# DATABASE_URL existe déjà côté backend, même projet.
printf '%s' "$CLE_RESEND" | gcloud secrets versions add RESEND_API_KEY --data-file=- --project fightclubs-match
cp functions/.env.example functions/.env.fightclubs-match   # puis renseigner FRONTEND_URL et MAIL_FROM
firebase deploy --only functions
```

Le compte de service de la fonction doit avoir accès au secret `DATABASE_URL` (Secret Manager) ; `firebase deploy` l'accorde pour les secrets déclarés.

Test manuel : Cloud Scheduler → job `firebase-schedule-fighterUpdateReminder-europe-west1` → « Forcer l'exécution ».
