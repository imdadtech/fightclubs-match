import { prisma } from "../../db/prisma.js";
import { formatKg, t } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { Discipline } from "../../generated/prisma/enums.js";
import { toFighterDto, withRelations } from "../fighter/fighter.dto.js";
import type { FighterWithRelations } from "../fighter/fighter.dto.js";
import { compare, isNearWeight, weightsNear } from "../opponent/compatibility.js";

/** Une annonce est urgente quand le combat a lieu dans moins de 3 semaines. */
const URGENT_DAYS = 21;
const DAY_MS = 86_400_000;

/** Aujourd'hui à minuit UTC (les dates de combat sont des dates sans heure). */
export const today = () => new Date(new Date().toISOString().slice(0, 10));
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const isUrgent = (fightDate: Date) => fightDate.getTime() - today().getTime() < URGENT_DAYS * DAY_MS;

export interface Criteria {
  discipline: Discipline;
  weightClassKg: number;
  minFights?: number | null;
  maxFights?: number | null;
  minWins?: number | null;
  maxLosses?: number | null;
}

/** Palmarès qui remplit les critères de l'adversaire recherché. */
export const recordWhere = (c: Criteria): Prisma.FighterRecordWhereInput => ({
  discipline: c.discipline,
  fights: { gte: c.minFights ?? undefined, lte: c.maxFights ?? undefined },
  wins: { gte: c.minWins ?? undefined },
  losses: { lte: c.maxLosses ?? undefined },
});

const meetsCriteria = (r: { fights: number; wins: number; losses: number }, c: Criteria) =>
  (c.minFights == null || r.fights >= c.minFights) &&
  (c.maxFights == null || r.fights <= c.maxFights) &&
  (c.minWins == null || r.wins >= c.minWins) &&
  (c.maxLosses == null || r.losses <= c.maxLosses);

/** Clubs compatibles (France uniquement : tous les clubs inscrits) : au moins un combattant actif qui remplit les critères. */
export async function compatibleClubIds(ownClubId: string, c: Criteria) {
  const clubs = await prisma.club.findMany({
    where: {
      id: { not: ownClubId },
      fighters: { some: { deletedAt: null, weightClassesKg: { hasSome: weightsNear([c.weightClassKg]) }, records: { some: recordWhere(c) } } },
    },
    select: { id: true },
  });
  return clubs.map((club) => club.id);
}

/**
 * Arrête les annonces dont le jour du combat est arrivé : clôturées (« EXPIRED »), réponses en attente déclinées.
 * Appelée avant chaque lecture plutôt que par une tâche planifiée.
 */
export async function expireAnnouncements() {
  const due = await prisma.announcement.findMany({ where: { status: "ACTIVE", fightDate: { lte: today() } }, select: { id: true } });
  if (due.length === 0) return;
  const ids = due.map((a) => a.id);
  const now = new Date();
  await prisma.$transaction([
    prisma.announcementResponse.updateMany({ where: { announcementId: { in: ids }, status: "PENDING" }, data: { status: "DECLINED", respondedAt: now } }),
    prisma.announcement.updateMany({ where: { id: { in: ids } }, data: { status: "CLOSED", closeReason: "EXPIRED", closedAt: now } }),
  ]);
}

export const announcementInclude = {
  club: { select: { id: true, name: true, city: true, postalCode: true } },
  fighter: { include: withRelations },
  responses: { select: { status: true, seenAt: true, clubId: true } },
  _count: { select: { targets: true } },
} as const satisfies Prisma.AnnouncementInclude;

type AnnouncementRow = Prisma.AnnouncementGetPayload<{ include: typeof announcementInclude }>;

/** Représentation d'une annonce (côté club qui l'a publiée comme côté clubs qui l'ont reçue). */
export function toAnnouncementDto(a: AnnouncementRow) {
  return {
    id: a.id,
    kind: a.kind,
    sparring: a.sparring,
    status: a.status,
    closeReason: a.closeReason,
    urgent: a.status === "ACTIVE" && isUrgent(a.fightDate),
    club: a.club,
    fighter: a.fighter && !a.fighter.deletedAt ? toFighterDto(a.fighter, a.discipline) : null,
    discipline: a.discipline,
    weightClassKg: a.weightClassKg,
    fightDate: isoDate(a.fightDate),
    place: a.place,
    minFights: a.minFights,
    maxFights: a.maxFights,
    minWins: a.minWins,
    maxLosses: a.maxLosses,
    purse: a.purse,
    message: a.message,
    createdAt: a.createdAt,
    closedAt: a.closedAt,
    sentTo: a._count.targets,
    responseCount: a.responses.length,
    newResponseCount: a.responses.filter((r) => !r.seenAt).length,
  };
}

/**
 * Compatibilité d'un combattant proposé en réponse : « very » s'il remplit les critères de l'annonce, a la catégorie
 * de poids demandée et (annonce SEEK) une expérience proche de celle du combattant de l'annonce ; sinon « ok » (à vérifier).
 */
export function responseCompatibility(a: Criteria & { fighter: FighterWithRelations | null }, proposed: FighterWithRelations) {
  const record = proposed.records.find((r) => r.discipline === a.discipline);
  const fits = Boolean(record && meetsCriteria(record, a)) && proposed.weightClassesKg.some((w) => isNearWeight(w, a.weightClassKg));
  const close = !a.fighter || compare(a.fighter, proposed, a.discipline, [a.weightClassKg]).compatibility === "very";
  return fits && close ? ("very" as const) : ("ok" as const);
}

/** Coordonnées qu'un club a accepté de partager à l'inscription (chaque canal séparément). */
export async function clubContact(clubId: string) {
  const club = await prisma.club.findUniqueOrThrow({
    where: { id: clubId },
    include: { users: { select: { email: true }, orderBy: { createdAt: "asc" }, take: 1 } },
  });
  const phone = club.sharePhone ? club.contactPhone : null;
  return {
    club: { name: club.name, city: club.city, postalCode: club.postalCode },
    contact: {
      whatsapp: phone && club.phoneHasWhatsapp ? phone : null,
      email: club.shareEmail ? (club.users[0]?.email ?? null) : null,
      phone,
    },
  };
}

/** Titre d'une annonce dans les notifications push : « Lyon Fight Academy cherche un −71 kg ». */
export const pushTitle = (locale: Locale, a: { weightClassKg: number; sparring: boolean }, clubName: string) =>
  t(locale, a.sparring ? "{club} cherche un sparring {weight}" : "{club} cherche un {weight}", { club: clubName, weight: formatKg(locale, a.weightClassKg) });

export type { FighterWithRelations };
