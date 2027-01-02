/** Sélection des boxeurs qu'un club envoie à un interclub : compétiteurs et adhérents loisirs. */
import type { z } from "zod";
import { prisma } from "../../db/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { categoryFromBirthDate } from "../interclub/interclub.matching.js";
import type { selectionSchema } from "./lineup.schemas.js";

type Tx = Prisma.TransactionClient;

export interface Selection {
  fighterIds: string[];
  memberIds: string[];
}

/** Aujourd'hui à minuit UTC : la sélection reste modifiable jusqu'au jour de l'interclub inclus. */
export const today = () => new Date(new Date().toISOString().slice(0, 10));

const fighterWhere = (clubId: string) => ({ clubId, deletedAt: null });
// Loisir : adhérent présent sans fiche combattant (ou dont la fiche a été supprimée).
const leisureWhere = (clubId: string) => ({ clubId, archivedAt: null, OR: [{ fighterId: null }, { fighter: { deletedAt: { not: null } } }] });

/** Tous les membres du club qu'on peut envoyer à un interclub. */
export async function roster(clubId: string) {
  const [fighters, members] = await Promise.all([
    prisma.fighter.findMany({ where: fighterWhere(clubId), orderBy: [{ firstName: "asc" }, { lastName: "asc" }] }),
    prisma.member.findMany({ where: leisureWhere(clubId), orderBy: [{ firstName: "asc" }, { lastName: "asc" }] }),
  ]);
  return [
    ...fighters.map((f) => ({
      fighterId: f.id,
      memberId: null,
      firstName: f.firstName,
      lastName: f.lastName,
      sex: f.sex,
      birthDate: f.birthDate.toISOString().slice(0, 10),
      weightKg: Math.min(...f.weightClassesKg),
    })),
    ...members.map((m) => ({
      fighterId: null,
      memberId: m.id,
      firstName: m.firstName,
      lastName: m.lastName,
      sex: m.sex,
      birthDate: m.birthDate?.toISOString().slice(0, 10) ?? null,
      weightKg: m.weightKg,
    })),
  ];
}

/**
 * Vérifie que les boxeurs sont bien ceux du club et enregistre les infos saisies pour les loisirs.
 * Renvoie la sélection, ou le code d'erreur.
 */
export async function saveSelection(clubId: string, { boxers }: z.infer<typeof selectionSchema>): Promise<Selection | "boxer_not_found" | "incomplete_boxer"> {
  const fighterIds = [...new Set(boxers.flatMap((b) => ("fighterId" in b ? [b.fighterId] : [])))];
  const picks = new Map(boxers.flatMap((b) => ("memberId" in b ? [[b.memberId, b] as const] : [])));
  const memberIds = [...picks.keys()];
  const [fighterCount, members] = await Promise.all([
    prisma.fighter.count({ where: { ...fighterWhere(clubId), id: { in: fighterIds } } }),
    prisma.member.findMany({ where: { ...leisureWhere(clubId), id: { in: memberIds } } }),
  ]);
  if (fighterCount !== fighterIds.length || members.length !== memberIds.length) return "boxer_not_found";

  const updates = members.map((m) => {
    const p = picks.get(m.id)!;
    return { id: m.id, sex: p.sex ?? m.sex, birthDate: p.birthDate ? new Date(p.birthDate) : m.birthDate, weightKg: p.weightKg ?? m.weightKg };
  });
  if (updates.some((u) => !u.sex || !u.birthDate || !u.weightKg)) return "incomplete_boxer";
  await prisma.$transaction(updates.map(({ id, ...data }) => prisma.member.update({ where: { id }, data })));
  return { fighterIds, memberIds };
}

/** Les boxeurs d'une sélection, prêts à être ajoutés à un interclub (les supprimés sont ignorés). */
async function selectedBoxers(db: Tx, clubId: string, s: Selection) {
  const [fighters, members] = await Promise.all([
    db.fighter.findMany({ where: { ...fighterWhere(clubId), id: { in: s.fighterIds } }, include: { records: true } }),
    db.member.findMany({ where: { clubId, id: { in: s.memberIds } } }),
  ]);
  return [
    ...fighters.map((f) => ({
      fighterId: f.id,
      memberId: null,
      firstName: f.firstName,
      lastName: f.lastName,
      sex: f.sex,
      ageCategory: categoryFromBirthDate(f.birthDate),
      weightKg: Math.min(...f.weightClassesKg),
      fights: f.records.reduce((sum, r) => sum + r.fights, 0),
    })),
    ...members.flatMap((m) =>
      m.sex && m.birthDate && m.weightKg
        ? [{ fighterId: null, memberId: m.id, firstName: m.firstName, lastName: m.lastName, sex: m.sex, ageCategory: categoryFromBirthDate(m.birthDate), weightKg: m.weightKg, fights: 0 }]
        : [],
    ),
  ];
}

/** Résumé d'une sélection montré à l'organisateur avant qu'il accepte. */
export async function describeSelection(clubId: string, s: Selection) {
  const boxers = await selectedBoxers(prisma, clubId, s);
  return boxers.map((b) => ({ firstName: b.firstName, lastName: b.lastName, competitor: b.fighterId !== null, weightKg: b.weightKg }));
}

/**
 * Aligne les boxeurs d'un participant sur la sélection. Les boxeurs gardés ne changent pas (pesée), ceux retirés
 * emportent leurs sparrings, ceux saisis à la main par l'organisateur ne sont pas touchés.
 */
export async function syncParticipant(tx: Tx, participantId: string, clubId: string, s: Selection) {
  const participant = await tx.interclubClub.findFirst({ where: { id: participantId, clubId }, include: { boxers: true } });
  if (!participant) return;
  const wanted = await selectedBoxers(tx, clubId, s);
  const key = (b: { fighterId: string | null; memberId: string | null }) => b.fighterId ?? b.memberId;
  const keep = new Set(wanted.map(key));
  const present = new Set(participant.boxers.map(key));
  await tx.interclubBoxer.deleteMany({ where: { id: { in: participant.boxers.filter((b) => key(b) && !keep.has(key(b))).map((b) => b.id) } } });
  await tx.interclubBoxer.createMany({
    data: wanted.filter((b) => !present.has(key(b))).map((b) => ({ ...b, participantId, interclubId: participant.interclubId })),
  });
}

/** Ajoute le club accepté (ou le retrouve s'il est déjà invité) et reprend sa sélection. */
export async function addToInterclub(
  tx: Tx,
  interclub: { id: string; participants: { id: string; clubId: string | null; position: number }[] },
  club: { id: string; name: string },
  selection: Selection,
) {
  const existing = interclub.participants.find((p) => p.clubId === club.id);
  const position = Math.max(0, ...interclub.participants.map((p) => p.position)) + 1;
  const participantId = existing?.id ?? (await tx.interclubClub.create({ data: { interclubId: interclub.id, clubId: club.id, name: club.name, position } })).id;
  await syncParticipant(tx, participantId, club.id, selection);
  return participantId;
}

/**
 * Ajoute un club à un interclub. S'il avait répondu à une annonce de l'organisateur pour le même jour et été accepté,
 * sa sélection est reprise ; sinon, un club invité (autre que l'organisateur) est à prévenir pour qu'il choisisse.
 */
export async function addGuestClub(tx: Tx, interclub: { id: string; clubId: string; date: Date }, club: { id: string | null; name: string }, position: number) {
  const participant = await tx.interclubClub.create({ data: { interclubId: interclub.id, clubId: club.id, name: club.name, position } });
  if (!club.id || club.id === interclub.clubId) return { toInvite: null };
  const response = await tx.interclubCallResponse.findFirst({
    where: { clubId: club.id, status: "ACCEPTED", call: { clubId: interclub.clubId, date: interclub.date } },
    orderBy: { createdAt: "desc" },
  });
  if (!response) return { toInvite: { clubId: club.id, participantId: participant.id } };
  await syncParticipant(tx, participant.id, club.id, response);
  await tx.interclubCallResponse.update({ where: { id: response.id }, data: { participantId: participant.id } });
  return { toInvite: null };
}
