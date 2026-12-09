# Événements

Un club publie un événement : gala, tournoi ou stage. Il est mis en avant sur la page d'accueil du site (`/`), visible sans connexion, jusqu'à sa date.

## Règle d'affichage

Un **gala** ou un **tournoi** n'est mis en avant que les 7 jours qui précèdent sa date. Un **stage** l'est dès sa publication.

| Phase | Gala, tournoi | Stage | Page d'accueil | « Mes événements » du club |
|---|---|---|---|---|
| Programmé | plus de 7 jours avant la date | jamais | non | oui, « Programmé · dès le … » |
| Mis en avant | de 7 jours avant la date au jour J compris | de la publication au jour J compris | **oui** | oui, « Mis en avant » |
| Terminé | à partir du lendemain de la date | idem | **non** | oui, « Terminé » (suppression seulement) |

- La durée de 7 jours est la même pour tous les clubs. Les types concernés et la durée sont dans `backend/src/modules/event/event.service.ts` (`WINDOWED_TYPES`, `HIGHLIGHT_DAYS`).
- Aucune tâche planifiée : la phase est calculée à chaque lecture à partir de la date du jour. Un événement passé n'est donc plus renvoyé par l'API publique et son affiche n'est plus servie.
- Les dates sont des jours sans heure, comparés à minuit UTC (comme les annonces).

## Contenu d'un événement

Titre, type (gala, tournoi ou stage), date, lieu, disciplines (facultatif, plusieurs possibles), description (facultative, 2 000 caractères), lien d'inscription ou d'information (facultatif, http ou https) et affiche (facultative).

La date ne peut pas être dans le passé ; un événement passé ne se modifie plus.

## Impressions

Chaque événement compte le nombre de fois où il a été affiché sur la page d'accueil. Le club le voit dans « Mes événements » (« 12 impressions »).

- Une impression = l'événement figure dans la liste de l'accueil d'un visiteur. Le navigateur le signale une seule fois par événement et par session de navigation (`sessionStorage`) : un rechargement ne recompte pas.
- Seuls les événements mis en avant sont comptés ; ni la liste « Mes événements », ni un événement programmé ou terminé ne comptent.
- Le compteur (`ClubEvent.impressions`) est incrémenté en SQL sans toucher `updatedAt`, qui sert à rafraîchir l'affiche en cache.
- Aucune donnée sur le visiteur n'est enregistrée, et l'API publique n'expose pas le compteur.
- C'est une mesure indicative : elle ne filtre pas les robots et un visiteur qui ouvre un nouvel onglet est recompté.

## Affiche

- Fichier JPEG, PNG ou WebP de **10 Mo maximum** choisi par le club.
- Le navigateur la réduit avant l'envoi (1 400 px sur le grand côté, JPEG, environ 1,5 Mo au plus) : la page d'accueil est publique et doit rester légère. Voir `frontend/src/lib/image.ts`.
- L'API accepte jusqu'à 10 Mo et vérifie le type d'image à ses premiers octets.

### Stockage

| Environnement | Où | Réglage |
|---|---|---|
| Production | bucket Google Cloud Storage privé `fightclubs-match-event-posters` (`europe-west1`) | variable `POSTER_BUCKET` |
| Développement | dossier `backend/uploads/posters` (ignoré par git) | `POSTER_BUCKET` vide |

- La base ne garde que le nom du fichier (`ClubEvent.posterKey`) et son type. Le code est dans `backend/src/modules/event/poster.storage.ts`.
- Le bucket n'est pas public : l'API lit le fichier et le sert elle-même (`GET /events/:id/poster`). Elle peut ainsi refuser l'affiche d'un événement passé.
- Chaque envoi crée un nouveau fichier ; l'ancien est supprimé, comme l'affiche d'un événement supprimé.
- En production sans `POSTER_BUCKET`, l'envoi d'une affiche est refusé (503) plutôt qu'écrit sur le disque de Cloud Run, qui est effacé à chaque redémarrage.

Le bucket, le droit d'écriture du compte de service de Cloud Run (`roles/storage.objectAdmin`) et la variable `POSTER_BUCKET` sont déclarés dans `backend/backend.tf`.

## API

| Route | Accès | Rôle |
|---|---|---|
| `GET /events/featured` | public | événements mis en avant, du plus proche au plus lointain |
| `GET /events/:id/poster` | public | affiche d'un événement qui n'est pas passé |
| `POST /events/impressions` | public | `{ ids }` : compte une impression pour chaque événement mis en avant listé (50 au plus) |
| `GET /events` | club | mes événements (à venir, puis passés) |
| `POST /events`, `PUT /events/:id`, `DELETE /events/:id` | club | publier, modifier, supprimer |
| `PUT /events/:id/poster`, `DELETE /events/:id/poster` | club | envoyer ou retirer l'affiche (corps = l'image) |

L'API publique expose uniquement ce que le club a publié : titre, type, disciplines, date, lieu, description, lien, affiche, nom et ville du club. Aucune coordonnée de contact.
