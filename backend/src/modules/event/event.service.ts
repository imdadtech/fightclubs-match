import type { Prisma } from "../../generated/prisma/client.js";

/** Un événement est mis en avant les 7 jours qui précèdent sa date, jour J compris. */
export const HIGHLIGHT_DAYS = 7;
const DAY_MS = 86_400_000;

/** Aujourd'hui à minuit UTC (les dates d'événement sont des dates sans heure). */
export const today = () => new Date(new Date().toISOString().slice(0, 10));
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY_MS);

/** Premier jour où l'événement est mis en avant. */
export const visibleFrom = (eventDate: Date) => addDays(eventDate, -HIGHLIGHT_DAYS);

/** « scheduled » : pas encore mis en avant · « live » : mis en avant · « past » : date passée, plus affiché. */
export function phaseOf(eventDate: Date) {
  const now = today();
  if (eventDate < now) return "past" as const;
  return eventDate > addDays(now, HIGHLIGHT_DAYS) ? ("scheduled" as const) : ("live" as const);
}

/** Événements à mettre en avant maintenant : de aujourd'hui à dans 7 jours. */
export const liveWhere = (): Prisma.ClubEventWhereInput => ({ eventDate: { gte: today(), lte: addDays(today(), HIGHLIGHT_DAYS) } });

export const eventInclude = { club: { select: { id: true, name: true, city: true } } } as const satisfies Prisma.ClubEventInclude;

/** Tout sauf l'image : elle est servie à part (`/events/:id/poster`). */
export const withoutPoster = { poster: true } as const satisfies Prisma.ClubEventOmit;

type EventRow = Prisma.ClubEventGetPayload<{ include: typeof eventInclude; omit: typeof withoutPoster }>;

export function toEventDto(e: EventRow) {
  return {
    id: e.id,
    title: e.title,
    type: e.type,
    discipline: e.discipline,
    eventDate: isoDate(e.eventDate),
    visibleFrom: isoDate(visibleFrom(e.eventDate)),
    phase: phaseOf(e.eventDate),
    place: e.place,
    description: e.description,
    link: e.link,
    hasPoster: e.posterType !== null,
    // Change à chaque modification : sert à rafraîchir l'affiche en cache
    version: e.updatedAt.getTime(),
    club: e.club,
  };
}
