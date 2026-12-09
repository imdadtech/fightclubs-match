import type { EventType, Prisma } from "../../generated/prisma/client.js";

/** Galas et tournois sont mis en avant les 7 jours qui précèdent leur date, jour J compris. */
export const HIGHLIGHT_DAYS = 7;
/** Types soumis à la fenêtre de 7 jours ; les autres (stages) sont affichés dès leur publication. */
export const WINDOWED_TYPES = ["GALA", "TOURNAMENT"] as const satisfies EventType[];
const DAY_MS = 86_400_000;

/** Aujourd'hui à minuit UTC (les dates d'événement sont des dates sans heure). */
export const today = () => new Date(new Date().toISOString().slice(0, 10));
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY_MS);

const isWindowed = (type: EventType) => (WINDOWED_TYPES as readonly EventType[]).includes(type);

/** Premier jour où l'événement est mis en avant : 7 jours avant pour un gala ou un tournoi, sa publication sinon. */
export const visibleFrom = (e: { type: EventType; eventDate: Date; createdAt: Date }) =>
  isWindowed(e.type) ? addDays(e.eventDate, -HIGHLIGHT_DAYS) : new Date(isoDate(e.createdAt));

/** « scheduled » : pas encore mis en avant · « live » : mis en avant · « past » : date passée, plus affiché. */
export function phaseOf(e: { type: EventType; eventDate: Date }) {
  const now = today();
  if (e.eventDate < now) return "past" as const;
  if (!isWindowed(e.type)) return "live" as const;
  return e.eventDate > addDays(now, HIGHLIGHT_DAYS) ? ("scheduled" as const) : ("live" as const);
}

/** Événements à mettre en avant maintenant : galas et tournois d'ici 7 jours, stages à venir. */
export const liveWhere = (): Prisma.ClubEventWhereInput => ({
  eventDate: { gte: today() },
  OR: [{ type: { notIn: [...WINDOWED_TYPES] } }, { eventDate: { lte: addDays(today(), HIGHLIGHT_DAYS) } }],
});

export const eventInclude = { club: { select: { id: true, name: true, city: true } } } as const satisfies Prisma.ClubEventInclude;

type EventRow = Prisma.ClubEventGetPayload<{ include: typeof eventInclude }>;

export function toEventDto(e: EventRow) {
  return {
    id: e.id,
    title: e.title,
    type: e.type,
    disciplines: e.disciplines,
    eventDate: isoDate(e.eventDate),
    visibleFrom: isoDate(visibleFrom(e)),
    phase: phaseOf(e),
    place: e.place,
    description: e.description,
    link: e.link,
    hasPoster: e.posterKey !== null,
    // Change à chaque modification : l'URL de l'affiche change, le navigateur ne ressert pas l'ancienne
    version: e.updatedAt.getTime(),
    club: e.club,
  };
}

/** Vue du club propriétaire : l'événement avec son nombre d'impressions (non exposé publiquement). */
export const toOwnerEventDto = (e: EventRow) => ({ ...toEventDto(e), impressions: e.impressions });
