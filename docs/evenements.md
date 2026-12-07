# Événements

Un club publie un événement (gala, tournoi, stage ou autre). Il est mis en avant sur la page d'accueil du site (`/`), visible sans connexion, pendant une durée fixe avant sa date.

## Règle d'affichage

| Phase | Quand | Page d'accueil | « Mes événements » du club |
|---|---|---|---|
| Programmé | plus de 7 jours avant la date | non | oui, « Programmé · dès le … » |
| Mis en avant | de 7 jours avant la date au jour J compris | **oui** | oui, « Mis en avant » |
| Terminé | à partir du lendemain de la date | **non** | oui, « Terminé » (suppression seulement) |

- La durée de 7 jours est la même pour tous les clubs (`HIGHLIGHT_DAYS`, `backend/src/modules/event/event.service.ts`).
- Aucune tâche planifiée : la phase est calculée à chaque lecture à partir de la date du jour. Un événement passé n'est donc plus renvoyé par l'API publique et son affiche n'est plus servie.
- Les dates sont des jours sans heure, comparés à minuit UTC (comme les annonces).

## Contenu d'un événement

Titre, type (gala, tournoi, stage, autre), date, lieu, discipline (facultative), description (facultative, 2 000 caractères), lien d'inscription ou d'information (facultatif, http ou https) et affiche (facultative).

La date ne peut pas être dans le passé ; un événement passé ne se modifie plus.

## Affiche

- Fichier JPEG, PNG ou WebP de **10 Mo maximum** choisi par le club.
- Le navigateur la réduit avant l'envoi (1 400 px sur le grand côté, JPEG, environ 1,5 Mo au plus) : la page d'accueil est publique et doit rester légère. Voir `frontend/src/lib/image.ts`.
- L'API accepte jusqu'à 10 Mo, vérifie le type d'image à ses premiers octets et la stocke dans la base (colonne `ClubEvent.poster`). Il n'y a pas de stockage de fichiers séparé.

## API

| Route | Accès | Rôle |
|---|---|---|
| `GET /events/featured` | public | événements mis en avant, du plus proche au plus lointain |
| `GET /events/:id/poster` | public | affiche d'un événement qui n'est pas passé |
| `GET /events` | club | mes événements (à venir, puis passés) |
| `POST /events`, `PUT /events/:id`, `DELETE /events/:id` | club | publier, modifier, supprimer |
| `PUT /events/:id/poster`, `DELETE /events/:id/poster` | club | envoyer ou retirer l'affiche (corps = l'image) |

L'API publique expose uniquement ce que le club a publié : titre, type, discipline, date, lieu, description, lien, affiche, nom et ville du club. Aucune coordonnée de contact.
