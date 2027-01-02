import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import type { Fighter, FighterRecord, Interclub, InterclubBoxer, InterclubClub, Sparring } from "../../generated/prisma/client.js";
import { ageCategoriesWithin, ageCompatible, categoryFromAge, categoryFromBirthDate, compare, proposePairs } from "./interclub.matching.js";
import type { MatchBoxer, Thresholds } from "./interclub.matching.js";
import {
  createBoxerSchema,
  createInterclubSchema,
  createSparringSchema,
  searchClubsSchema,
  updateBoxerSchema,
  updateInterclubSchema,
  updateSparringSchema,
  validateSparringsSchema,
} from "./interclub.schemas.js";

type Boxer = InterclubBoxer & { participant: InterclubClub };

/** Club participant à créer, avec les combattants à reprendre (vide pour un club saisi à la main). */
interface ParticipantSource {
  id: string | null;
  name: string;
  fighters: (Fighter & { records: FighterRecord[] })[];
}

const withParticipant = { participant: true } as const;
const validation = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

const thresholds = (i: Pick<Interclub, "maxWeightGapKg" | "maxAgeCategoryGap">): Thresholds => ({
  maxWeightGapKg: i.maxWeightGapKg,
  maxAgeCategoryGap: i.maxAgeCategoryGap,
});

const toMatch = (b: Boxer): MatchBoxer => ({
  id: b.id,
  participantId: b.participantId,
  clubPosition: b.participant.position,
  sex: b.sex,
  ageCategory: b.ageCategory,
  weightKg: b.weightKg,
  fights: b.fights,
});

const boxerDto = (b: Boxer) => ({
  id: b.id,
  firstName: b.firstName,
  lastName: b.lastName,
  sex: b.sex,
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
  maxAgeCategoryGap: i.maxAgeCategoryGap,
  clubs: [...participants]
    .sort((a, b) => a.position - b.position)
    .map((p) => ({ id: p.id, clubId: p.clubId, name: p.name, boxerCount: p._count.boxers, own: p.clubId === i.clubId })),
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

const fighterSource = { id: true, name: true, fighters: { where: { deletedAt: null }, include: { records: true } } } as const;

/** Un club FightClubs prêt à être ajouté comme participant, avec ses combattants. */
export const clubSource = (clubId: string) => prisma.club.findUniqueOrThrow({ where: { id: clubId }, select: fighterSource });

/** Clé d'unicité d'un participant : son club FightClubs, sinon son nom. */
const participantKey = (p: { id: string | null; name: string }) => p.id ?? `manual:${p.name.toLowerCase()}`;

/** Clubs invités à partir de la saisie, dans l'ordre ; null si un club FightClubs n'existe pas. */
async function guestSources(guests: ({ clubId: string } | { name: string })[]): Promise<ParticipantSource[] | null> {
  const clubIds = [...new Set(guests.flatMap((g) => ("clubId" in g ? [g.clubId] : [])))];
  const clubs = await prisma.club.findMany({ where: { id: { in: clubIds } }, select: fighterSource });
  if (clubs.length !== clubIds.length) return null;
  return guests.map((g) => ("name" in g ? { id: null, name: g.name, fighters: [] } : clubs.find((c) => c.id === g.clubId)!));
}

/** Un même club ne peut pas apparaître deux fois (`taken` : participants déjà présents). */
function uniqueParticipants(participants: ParticipantSource[], taken: string[] = []) {
  const seen = new Set(taken);
  return participants.filter((p) => {
    const key = participantKey(p);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Ajoute un club à l'interclub et reprend ses combattants (poids = plus petite catégorie, combats = tous palmarès confondus). */
export async function addParticipant(tx: Tx, interclubId: string, p: ParticipantSource, position: number) {
  const participant = await tx.interclubClub.create({ data: { interclubId, clubId: p.id, name: p.name, position } });
  await tx.interclubBoxer.createMany({
    data: p.fighters.map((f) => ({
      interclubId,
      participantId: participant.id,
      fighterId: f.id,
      firstName: f.firstName,
      lastName: f.lastName,
      sex: f.sex,
      ageCategory: categoryFromBirthDate(f.birthDate),
      weightKg: Math.min(...f.weightClassesKg),
      fights: f.records.reduce((sum, r) => sum + r.fights, 0),
    })),
  });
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
 * Crée l'interclub : le club connecté est l'organisateur, et participe (premier onglet) sauf avec `includeOwnClub`
 * à faux ; il faut alors au moins deux clubs invités. Les combattants des clubs FightClubs
 * sont repris (poids = plus petite catégorie, combats = tous palmarès confondus) ; un club hors FightClubs démarre vide.
 */
export async function createInterclub(req: Request, res: Response) {
  const parsed = createInterclubSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const { guests, includeOwnClub, ...input } = parsed.data;

  if (guests.some((g) => "clubId" in g && g.clubId === req.clubId)) return res.status(400).json({ error: "own_club_as_guest" });
  const sources = await guestSources(guests);
  if (!sources) return res.status(404).json({ error: "club_not_found" });
  const own = includeOwnClub ? await prisma.club.findUniqueOrThrow({ where: { id: req.clubId }, select: fighterSource }) : null;
  const participants = uniqueParticipants(own ? [own, ...sources] : sources);
  if (participants.length < 2) return res.status(400).json({ error: "not_enough_clubs" });

  const id = await prisma.$transaction(async (tx) => {
    const interclub = await tx.interclub.create({
      data: { ...input, date: new Date(`${input.date}T00:00:00.000Z`), clubId: req.clubId! },
    });
    // La position 0 reste réservée à l'organisateur, même absent.
    for (const [i, p] of participants.entries()) await addParticipant(tx, interclub.id, p, own ? i : i + 1);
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

/**
 * Modifie le nom, la date, l'écart de poids maximum, ajoute des clubs invités et retire ou remet le club organisateur.
 * Les sparrings existants sont gardés, sauf ceux de l'organisateur quand il se retire ;
 * les propositions non validées sont recalculées à l'ouverture de l'écran des propositions.
 */
export async function updateInterclub(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = updateInterclubSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const { addGuests, includeOwnClub, date, ...input } = parsed.data;
  if (addGuests.some((g) => "clubId" in g && g.clubId === req.clubId)) return res.status(400).json({ error: "own_club_as_guest" });
  const sources = await guestSources(addGuests);
  if (!sources) return res.status(404).json({ error: "club_not_found" });

  let error: "too_many_guests" | "not_enough_clubs" | undefined;
  await prisma.$transaction(async (tx) => {
    // Même verrou que les sparrings : deux ajouts simultanés ne créent pas le même club deux fois.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${interclub.id}))`;
    const existing = await tx.interclubClub.findMany({ where: { interclubId: interclub.id } });
    const added = uniqueParticipants(sources, existing.map((p) => participantKey({ id: p.clubId, name: p.name })));
    const own = existing.find((p) => p.clubId === interclub.clubId);
    const ownPlays = includeOwnClub ?? own !== undefined;
    const guestCount = existing.length + added.length - (own ? 1 : 0);
    // 10 invités au plus, comme à la création.
    if (guestCount > 10) return void (error = "too_many_guests");
    if (guestCount + (ownPlays ? 1 : 0) < 2) return void (error = "not_enough_clubs");

    const next = Math.max(0, ...existing.map((p) => p.position)) + 1;
    for (const [i, p] of added.entries()) await addParticipant(tx, interclub.id, p, next + i);
    // Ses boxeurs et leurs sparrings disparaissent en cascade.
    if (own && !ownPlays) await tx.interclubClub.delete({ where: { id: own.id } });
    if (!own && ownPlays) {
      const club = await tx.club.findUniqueOrThrow({ where: { id: interclub.clubId }, select: fighterSource });
      await addParticipant(tx, interclub.id, club, 0);
    }
    await tx.interclub.update({ where: { id: interclub.id }, data: { ...input, date: new Date(`${date}T00:00:00.000Z`) } });
  });
  if (error) return res.status(409).json({ error });
  res.status(204).end();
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
  const { participantId, note, age, ...data } = parsed.data;
  const participant = await prisma.interclubClub.findFirst({ where: { id: participantId, interclubId: interclub.id } });
  if (!participant) return res.status(404).json({ error: "club_not_found" });
  const boxer = await prisma.interclubBoxer.create({
    data: { ...data, ageCategory: categoryFromAge(age), note: note || null, interclubId: interclub.id, participantId },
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

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Sparring déjà existant entre deux boxeurs, dans un sens ou dans l'autre (hors `exceptId`). */
const findDuel = (tx: Tx, x: string, y: string, exceptId?: string) =>
  tx.sparring.findFirst({
    where: {
      id: exceptId ? { not: exceptId } : undefined,
      OR: [
        { boxerAId: x, boxerBId: y },
        { boxerAId: y, boxerBId: x },
      ],
    },
  });

/**
 * Un adversaire doit venir d'un autre club et d'une catégorie d'âge compatible (écart toléré de l'interclub). Le sexe n'est pas bloquant ici :
 * seules les propositions automatiques l'imposent, l'entraîneur peut choisir un mariage mixte (signalé).
 */
const canFace = (interclub: Interclub, subject: Boxer, opponent: Boxer) =>
  opponent.participantId !== subject.participantId && ageCompatible(subject.ageCategory, opponent.ageCategory, interclub.maxAgeCategoryGap);

/**
 * Crée un sparring choisi par l'entraîneur (même hors seuils). Un boxeur peut avoir plusieurs adversaires ;
 * seul le même duel ne peut pas exister deux fois.
 */
export async function createSparring(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = createSparringSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);
  const { boxerAId, boxerBId } = parsed.data;

  let error: string | undefined;
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${interclub.id}))`;
    const boxers = await tx.interclubBoxer.findMany({ where: { id: { in: [boxerAId, boxerBId] }, interclubId: interclub.id }, include: withParticipant });
    const subject = boxers.find((b) => b.id === boxerAId);
    const opponent = boxers.find((b) => b.id === boxerBId);
    if (!subject || !opponent) return void (error = "boxer_not_found");
    if (!canFace(interclub, subject, opponent)) return void (error = "opponent_not_allowed");
    if (await findDuel(tx, subject.id, opponent.id)) return void (error = "sparring_exists");
    await tx.sparring.create({ data: { interclubId: interclub.id, boxerAId: subject.id, boxerBId: opponent.id, coachChoice: true } });
  });
  if (error) return res.status(error === "boxer_not_found" ? 404 : 409).json({ error });
  res.status(201).json(await loadSparrings(interclub));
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
      if (!canFace(interclub, sparring.boxerA, opponent)) return void (error = "opponent_not_allowed");
      // L'adversaire garde ses autres sparrings ; on refuse seulement un duel qui existe déjà.
      if (await findDuel(tx, sparring.boxerAId, opponent.id, sparring.id)) return void (error = "sparring_exists");
      await tx.sparring.update({ where: { id: sparring.id }, data: { boxerBId: opponent.id, coachChoice: true } });
    }
    if (validated !== undefined) {
      await tx.sparring.update({ where: { id: sparring.id }, data: { validatedAt: validated ? (sparring.validatedAt ?? new Date()) : null } });
    }
  });
  if (error) return res.status(error === "opponent_not_found" ? 404 : 409).json({ error });
  res.json(await loadSparrings(interclub));
}

/**
 * Valide plusieurs sparrings d'un coup. Ceux déjà validés gardent leur numéro ; les nouveaux sont numérotés à la
 * suite, dans l'ordre de la liste. Un id disparu entre-temps (propositions recalculées) est ignoré.
 */
export async function validateSparrings(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const parsed = validateSparringsSchema.safeParse(req.body);
  if (!parsed.success) return validation(res, parsed.error);

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${interclub.id}))`;
    const pending = await tx.sparring.findMany({
      where: { id: { in: parsed.data.ids }, interclubId: interclub.id, validatedAt: null },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    // Une milliseconde d'écart : le numéro suit l'ordre de validation.
    const now = Date.now();
    for (const [i, s] of pending.entries()) await tx.sparring.update({ where: { id: s.id }, data: { validatedAt: new Date(now + i) } });
  });
  res.json(await loadSparrings(interclub));
}

/**
 * Adversaires possibles pour `subject` : autres clubs, catégorie d'âge compatible (ceux du même sexe d'abord). `CURRENT` : l'adversaire du sparring
 * modifié ; `PAIRED` : déjà opposé à `subject` dans un autre sparring (non sélectionnable) ; `BUSY` : déjà dans
 * d'autres sparrings, il peut quand même en faire un de plus.
 */
async function candidatesFor(interclub: Interclub, subject: Boxer, current?: SparringWithBoxers) {
  const [sparrings, boxers] = await Promise.all([
    prisma.sparring.findMany({ where: { interclubId: interclub.id }, select: { id: true, boxerAId: true, boxerBId: true } }),
    prisma.interclubBoxer.findMany({
      where: { interclubId: interclub.id, id: { not: subject.id }, participantId: { not: subject.participantId }, ageCategory: { in: ageCategoriesWithin(subject.ageCategory, interclub.maxAgeCategoryGap) } },
      include: withParticipant,
    }),
  ]);
  const t = thresholds(interclub);
  const match = toMatch(subject);
  const candidates = boxers.map((b) => {
    const own = sparrings.filter((s) => s.boxerAId === b.id || s.boxerBId === b.id);
    const facesSubject = own.some((s) => s.id !== current?.id && (s.boxerAId === subject.id || s.boxerBId === subject.id));
    const status = current?.boxerBId === b.id ? "CURRENT" : facesSubject ? "PAIRED" : own.length > 0 ? "BUSY" : "FREE";
    return { boxer: boxerDto(b), compatibility: compare(match, toMatch(b), t), status, sparringCount: own.length };
  });
  const score = (c: (typeof candidates)[number]) => c.compatibility.weightGapKg + c.compatibility.fightGap;
  candidates.sort(
    (a, b) =>
      Number(a.status === "PAIRED") - Number(b.status === "PAIRED") ||
      Number(a.compatibility.level === "sex") - Number(b.compatibility.level === "sex") ||
      a.sparringCount - b.sparringCount ||
      score(a) - score(b) ||
      a.boxer.lastName.localeCompare(b.boxer.lastName),
  );
  return { subject: boxerDto(subject), candidates };
}

/** Adversaires possibles pour remplacer celui d'un sparring. */
export async function listCandidates(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const sparring = await findSparring(req, interclub);
  if (!sparring) return res.status(404).json({ error: "sparring_not_found" });
  res.json(await candidatesFor(interclub, sparring.boxerA, sparring));
}

/** Adversaires possibles pour ajouter un sparring à un boxeur. */
export async function listBoxerCandidates(req: Request, res: Response) {
  const interclub = await findOwn(req);
  if (!interclub) return res.status(404).json({ error: "interclub_not_found" });
  const boxer = await prisma.interclubBoxer.findFirst({ where: { id: String(req.params.boxerId), interclubId: interclub.id }, include: withParticipant });
  if (!boxer) return res.status(404).json({ error: "boxer_not_found" });
  res.json(await candidatesFor(interclub, boxer));
}
