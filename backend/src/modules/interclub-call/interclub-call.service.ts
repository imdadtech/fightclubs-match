import { prisma } from "../../db/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { Discipline } from "../../generated/prisma/enums.js";

/** Aujourd'hui à minuit UTC (la date d'un interclub est une date sans heure). */
export const today = () => new Date(new Date().toISOString().slice(0, 10));

export const isOpen = (c: { closedAt: Date | null; date: Date }) => !c.closedAt && c.date > today();
export const openWhere = (): Prisma.InterclubCallWhereInput => ({ closedAt: null, date: { gt: today() } });

/** Département d'un code postal : 2 chiffres, 3 outre-mer (97x, 98x). */
export const departmentOf = (postalCode: string) => postalCode.slice(0, /^9[78]/.test(postalCode) ? 3 : 2);

/** Clubs du même département qui pratiquent au moins une des disciplines. */
export async function nearbyClubIds(ownClubId: string, disciplines: Discipline[]) {
  const own = await prisma.club.findUniqueOrThrow({ where: { id: ownClubId }, select: { postalCode: true } });
  const clubs = await prisma.club.findMany({
    where: { id: { not: ownClubId }, postalCode: { startsWith: departmentOf(own.postalCode) }, disciplines: { hasSome: disciplines } },
    select: { id: true },
  });
  return clubs.map((c) => c.id);
}

export const clubSummary = { select: { id: true, name: true, city: true, postalCode: true } } as const;

type CallRow = Prisma.InterclubCallGetPayload<{ include: { club: typeof clubSummary } }>;

export const toCallDto = (c: CallRow) => ({
  id: c.id,
  status: isOpen(c) ? ("ACTIVE" as const) : ("CLOSED" as const),
  date: c.date.toISOString().slice(0, 10),
  place: c.place,
  disciplines: c.disciplines,
  message: c.message,
  createdAt: c.createdAt,
  club: c.club,
});
