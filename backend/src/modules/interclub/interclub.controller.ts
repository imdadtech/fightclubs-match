import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import type { Fighter, FighterRecord, Interclub, InterclubBoxer, InterclubClub, Sparring } from "../../generated/prisma/client.js";
import { categoryFromBirthDate, compare, proposePairs } from "./interclub.matching.js";
import type { MatchBoxer, Thresholds } from "./interclub.matching.js";
import { createBoxerSchema, createInterclubSchema, searchClubsSchema, updateBoxerSchema, updateSparringSchema } from "./interclub.schemas.js";

type Boxer = InterclubBoxer & { participant: InterclubClub };

/** Club participant à créer, avec les combattants à reprendre (vide pour un club saisi à la main). */
interface ParticipantSource {
  id: string | null;
  name: string;
  fighters: (Fighter & { records: FighterRecord[] })[];
}

const withParticipant = { participant: true } as const;
const validation = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

const thresholds = (i: Pick<Interclub, "maxWeightGapKg" | "maxFightGap">): Thresholds => ({
  maxWeightGapKg: i.maxWeightGapKg,
  maxFightGap: i.maxFightGap,
});

const toMatch = (b: Boxer): MatchBoxer => ({
  id: b.id,
  participantId: b.participantId,
  clubPosition: b.participant.position,
  ageCategory: b.ageCategory,
  weightKg: b.weightKg,
  fights: b.fights,
});

const boxerDto = (b: Boxer) => ({
  id: b.id,
  firstName: b.firstName,
  lastName: b.lastName,
  ageCategory: b.ageCategory,
  weightKg: b.weightKg,
  fights: b.fights,
  note: b.note,
  origin: b.fighterId ? ("FIGHTCLUBS" as const) : ("MANUAL" as const),
  clubId: b.participantId,
  clubName: b.participant.name,
});

const interclubDto = (i: Interclub, participants: (InterclubClub & { _count: { boxers: number } })[]) => ({
  id: i.id,
  name: i.name,
  date: i.date.toISOString().slice(0, 10),
  maxWeightGapKg: i.maxWeightGapKg,
  maxFightGap: i.maxFightGap,
  clubs: [...participants]
    .sort((a, b) => a.position - b.position)
    .map((p) => ({ id: p.id, name: p.name, boxerCount: p._count.boxers })),
});

/** L'interclub du club connecté, ou null. */
const findOwn = (req: Request) =>
  prisma.interclub.findFirst({ where: { id: String(req.params.id), clubId: req.clubId } });

/** Sparrings de l'interclub avec leur numéro dans le programme (validés seulement, par ordre de validation). */
async function loadSparrings(interclub: Interclub) {
  const [sparrings, boxers] = await Promise.all([
    prisma.sparring.findMany({
      where: { interclubId: interclub.id },
      include: { boxerA: { include: withParticipant }, boxerB: { include: withParticipant } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.interclubBoxer.findMany({ where: { interclubId: interclub.id }, include: withParticipant }),
  ]);
  const numbers = new Map(
    sparrings
      .filter((s) => s.validatedAt)
      .sort((a, b) => a.validatedAt!.getTime() - b.validatedAt!.getTime() || a.id.localeCompare(b.id))
      .map((s, i) => [s.id, i + 1]),
  );
  const t = thresholds(interclub);
  const taken = new Set(sparrings.flatMap((s) => [s.boxerAId, s.boxerBId]));
  return {
    thresholds: t,
    sparrings: sparrings.map((s) => ({
      id: s.id,
      number: numbers.get(s.id) ?? null,
      validated: s.validatedAt !== null,
      coachChoice: s.coachChoice,
      boxerA: boxerDto(s.boxerA),
      boxerB: boxerDto(s.boxerB),
      compatibility: compare(toMatch(s.boxerA), toMatch(s.boxerB), t),
    })),
    unmatched: boxers.filter((b) => !taken.has(b.id)).map(boxerDto),
  };
}

/** Interclubs organisés par le club connecté. */
export async function listInterclubs(req: Request, res: Response) {
  const interclubs = await prisma.interclub.findMany({
    where: { clubId: req.clubId },
    include: { participants: { include: { _count: { select: { boxers: true } } } }, _count: { select: { sparrings: true } } },
    orderBy: { date: "desc" },
  });
  res.json(
    interclubs.map((i) => ({
      ...interclubDto(i, i.participants),
      sparringCount: i._count.sparrings,
    })),
  );
}

/** Clubs FightClubs (autres que le sien) qu'on peut inviter, recherchés par nom. */
export async function searchClubs(req: Request, res: Response) {
  const parsed = searchClubsSchema.safeParse(req.query);
  if (!parsed.success) return validation(res, parsed.error);
  const clubs = await prisma.club.findMany({
    where: { id: { not: req.clubId }, name: { contains: parsed.data.q ?? "", mode: "insensitive" } },
    select: { id: true, name: true, city: true },
    orderBy: { name: "asc" },
    take: 20,
  });
  res.json(clubs);
}

/**
 * Crée l'interclub : le club connecté est l'organisateur (premier onglet). Les combattants des clubs FightClubs
 * sont repris (poids = plus petite catégorie, combats = tous palmarès confondus) ; un club hors FightClubs démarre vide.
 */
export async function createInterclub(req: Request, res: Response) {
  const parsed = createInterclubSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const { guests, ...input } = parsed.data;

  const clubIds = [...new Set(guests.flatMap((g) => ("clubId" in g ? [g.clubId] : [])))];
  if (clubIds.includes(req.clubId!)) return res.status(400).json({ error: "own_club_as_guest" });
  const clubs = await prisma.club.findMany({
    where: { id: { in: clubIds } },
    select: { id: true, name: true, fighters: { where: { deletedAt: null }, include: { records: true } } },
  });
  if (clubs.length !== clubIds.length) return res.status(404).json({ error: "club_not_found" });
  const own = await prisma.club.findUniqueOrThrow({
    where: { id: req.clubId },
    select: { id: true, name: true, fighters: { where: { deletedAt: null }, include: { records: true } } },
  });

  const participants: ParticipantSource[] = [own];
  for (const g of guests) {
    if ("name" in g) participants.push({ id: null, name: g.name, fighters: [] });
    else {
      const club = clubs.find((c) => c.id === g.clubId);
      if (club) participants.push(club);
    }
  }
  // Un même club ne peut pas apparaître deux fois.
  const seen = new Set<string>();
  const unique = participants.filter((p) => {
    const key = p.id ?? `manual:${p.name.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const id = await prisma.$transaction(async (tx) => {
    const interclub = await tx.interclub.create({
      data: { ...input, date: new Date(`${input.date}T00:00:00.000Z`), clubId: req.clubId! },
    });
    for (const [position, p] of unique.entries()) {
      const participant = await tx.interclubClub.create({
        data: { interclubId: interclub.id, clubId: p.id, name: p.name, position },
      });
      await tx.interclubBoxer.createMany({
        data: p.fighters.map((f) => ({
          interclubId: interclub.id,
          participantId: participant.id,
          fighterId: f.id,
          firstName: f.firstName,
          lastName: f.lastName,
          ageCategory: categoryFromBirthDate(f.birthDate),
          weightKg: Math.min(...f.weightClassesKg),
          fights: f.records.reduce((sum, r) => sum + r.fights, 0),
        })),
      });
    }
    return interclub.id;
  });
  res.status(201).json({ id });
}

/** Interclub avec ses clubs et ses boxeurs (numérotés dans l'ordre : organisateur d'abord). */
export async function getInterclub(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const [participants, boxers] = await Promise.all([
    prisma.interclubClub.findMany({ where: { interclubId: interclub.id }, include: { _count: { select: { boxers: true } } } }),
    prisma.interclubBoxer.findMany({
      where: { interclubId: interclub.id },
      include: withParticipant,
      orderBy: [{ participant: { position: "asc" } }, { createdAt: "asc" }, { lastName: "asc" }],
    }),
  ]);
  res.json({ ...interclubDto(interclub, participants), boxers: boxers.map(boxerDto) });
}

/** Supprime l'interclub et, en cascade, ses clubs, boxeurs et sparrings. Irréversible. */
export async function deleteInterclub(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  await prisma.interclub.delete({ where: { id: interclub.id } });
  res.status(204).end();
}

/** Ajoute un boxeur à l'interclub uniquement (pas de fiche FightClubs créée). */
export async function addBoxer(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = createBoxerSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const { participantId, note, ...data } = parsed.data;
  const participant = await prisma.interclubClub.findFirst({ where: { id: participantId, interclubId: interclub.id } });
  if (!participant) return res.status(404).json({ error: "club_not_found" });
  const boxer = await prisma.interclubBoxer.create({
    data: { ...data, note: note || null, interclubId: interclub.id, participantId },
    include: withParticipant,
  });
  res.status(201).json(boxerDto(boxer));
}

/** Ajuste le poids d'un boxeur (pesée du jour de l'interclub). Les propositions sont recalculées à l'affichage. */
export async function updateBoxer(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = updateBoxerSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const boxer = await prisma.interclubBoxer.findFirst({ where: { id: String(req.params.boxerId), interclubId: interclub.id } });
  if (!boxer) return res.status(404).json({ error: "boxer_not_found" });
  const updated = await prisma.interclubBoxer.update({ where: { id: boxer.id }, data: parsed.data, include: withParticipant });
  res.json(boxerDto(updated));
}

/** Retire un boxeur de l'interclub ; ses sparrings (proposés ou validés) disparaissent en cascade. */
export async function deleteBoxer(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const boxer = await prisma.interclubBoxer.findFirst({ where: { id: String(req.params.boxerId), interclubId: interclub.id } });
  if (!boxer) return res.status(404).json({ error: "boxer_not_found" });
  await prisma.interclubBoxer.delete({ where: { id: boxer.id } });
  res.status(204).end();
}

export async function listSparrings(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  res.json(await loadSparrings(interclub));
}

/**
 * Recalcule les propositions : les sparrings validés ou choisis par l'entraîneur sont gardés, les autres sont
 * remplacés par un nouvel appariement des boxeurs restants.
 */
export async function refreshSparrings(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  await prisma.$transaction(async (tx) => {
    // Deux recalculs simultanés (ex. double appel au montage de l'écran) s'exécutent l'un après l'autre.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${interclub.id}))`;
    await tx.sparring.deleteMany({ where: { interclubId: interclub.id, validatedAt: null, coachChoice: false } });
    const kept = await tx.sparring.findMany({ where: { interclubId: interclub.id }, select: { boxerAId: true, boxerBId: true } });
    const taken = new Set(kept.flatMap((s) => [s.boxerAId, s.boxerBId]));
    const boxers = await tx.interclubBoxer.findMany({ where: { interclubId: interclub.id }, include: withParticipant });
    const pairs = proposePairs(boxers.filter((b) => !taken.has(b.id)).map(toMatch), thresholds(interclub));
    await tx.sparring.createMany({
      data: pairs.map(([a, b]) => ({ interclubId: interclub.id, boxerAId: a.id, boxerBId: b.id })),
    });
  });
  res.json(await loadSparrings(interclub));
}

type SparringWithBoxers = Sparring & { boxerA: Boxer; boxerB: Boxer };

async function findSparring(req: Request, interclub: Interclub): Promise<SparringWithBoxers | null> {
  return prisma.sparring.findFirst({
    where: { id: String(req.params.sparringId), interclubId: interclub.id },
    include: { boxerA: { include: withParticipant }, boxerB: { include: withParticipant } },
  });
}

/** Valide / dévalide un sparring, et/ou remplace l'adversaire du boxeur sujet (même hors seuils). */
export async function updateSparring(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = updateSparringSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const sparring = await findSparring(req, interclub);
  if (!sparring) return res.status(404).json({ error: "sparring_not_found" });
  const { validated, opponentId } = parsed.data;

  let error: string | undefined;
  await prisma.$transaction(async (tx) => {
    if (opponentId && opponentId !== sparring.boxerBId) {
      const opponent = await tx.interclubBoxer.findFirst({
        where: { id: opponentId, interclubId: interclub.id },
        include: withParticipant,
      });
      if (!opponent || opponent.id === sparring.boxerAId) return void (error = "opponent_not_found");
      if (opponent.participantId === sparring.boxerA.participantId || opponent.ageCategory !== sparring.boxerA.ageCategory) {
        return void (error = "opponent_not_allowed");
      }
      const other = await tx.sparring.findFirst({
        where: { interclubId: interclub.id, id: { not: sparring.id }, OR: [{ boxerAId: opponent.id }, { boxerBId: opponent.id }] },
      });
      if (other?.validatedAt) return void (error = "opponent_in_validated_sparring");
      // L'adversaire quitte sa proposition en cours ; l'ancien adversaire redevient libre.
      if (other) await tx.sparring.delete({ where: { id: other.id } });
      await tx.sparring.update({ where: { id: sparring.id }, data: { boxerBId: opponent.id, coachChoice: true } });
    }
    if (validated !== undefined) {
      await tx.sparring.update({ where: { id: sparring.id }, data: { validatedAt: validated ? (sparring.validatedAt ?? new Date()) : null } });
    }
  });
  if (error) return res.status(error === "opponent_not_found" ? 404 : 409).json({ error });
  res.json(await loadSparrings(interclub));
}

/** Adversaires possibles pour le boxeur sujet d'un sparring : autres clubs, même catégorie d'âge. */
export async function listCandidates(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const sparring = await findSparring(req, interclub);
  if (!sparring) return res.status(404).json({ error: "sparring_not_found" });

  const { sparrings } = await loadSparrings(interclub);
  const byBoxer = new Map(sparrings.flatMap((s) => [[s.boxerA.id, s] as const, [s.boxerB.id, s] as const]));
  const boxers = await prisma.interclubBoxer.findMany({
    where: {
      interclubId: interclub.id,
      id: { not: sparring.boxerAId },
      participantId: { not: sparring.boxerA.participantId },
      ageCategory: sparring.boxerA.ageCategory,
    },
    include: withParticipant,
  });
  const t = thresholds(interclub);
  const subject = toMatch(sparring.boxerA);
  const candidates = boxers.map((b) => {
    const s = byBoxer.get(b.id);
    const status = !s ? "FREE" : s.id === sparring.id ? "CURRENT" : s.validated ? "IN_SPARRING" : "IN_PROPOSAL";
    return {
      boxer: boxerDto(b),
      compatibility: compare(subject, toMatch(b), t),
      status,
      sparringNumber: status === "IN_SPARRING" ? s!.number : null,
    };
  });
  const score = (c: (typeof candidates)[number]) => c.compatibility.weightGapKg + c.compatibility.fightGap;
  candidates.sort(
    (a, b) => Number(a.status === "IN_SPARRING") - Number(b.status === "IN_SPARRING") || score(a) - score(b) || a.boxer.lastName.localeCompare(b.boxer.lastName),
  );
  res.json({ subject: boxerDto(sparring.boxerA), candidates });
}
