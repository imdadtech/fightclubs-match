import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { isOpponentUnlocked, unlockedFighterIds } from "../credit/credit.service.js";
import { toFighterDto, withLockedClub, withRelations } from "../fighter/fighter.dto.js";
import { mailClub } from "../notification/mail.js";
import { creditsEnabled } from "../feature/feature.flags.js";
import { formatDate, formatKg, t } from "../../lib/i18n.js";
import { notifyClub } from "../notification/push.js";
import {
  announcementInputSchema,
  closeSchema,
  listQuerySchema,
  reachQuerySchema,
  respondSchema,
} from "./announcement.schemas.js";
import type { AnnouncementInput } from "./announcement.schemas.js";
import {
  announcementInclude,
  clubContact,
  compatibleClubIds,
  expireAnnouncements,
  isoDate,
  pushTitle,
  responseCompatibility,
  toAnnouncementDto,
  today,
} from "./announcement.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

/** Annonce publiée par le club connecté (sinon 404, sans révéler son existence). */
async function loadOwn(req: Request, res: Response) {
  const a = await prisma.announcement.findFirst({ where: { id: String(req.params.id), clubId: req.clubId }, include: announcementInclude });
  if (!a) res.status(404).json({ error: "announcement_not_found" });
  return a ?? undefined;
}

/** Données Prisma d'une annonce validée ; vérifie le combattant (SEEK) et la date. */
async function toData(req: Request, res: Response, input: AnnouncementInput) {
  if (new Date(input.fightDate) <= today()) {
    res.status(400).json({ error: "date_passed" });
    return undefined;
  }
  let fighterId: string | null = null;
  if (input.kind === "SEEK") {
    const fighter = await prisma.fighter.findFirst({ where: { id: input.fighterId!, clubId: req.clubId, deletedAt: null } });
    if (!fighter) {
      res.status(404).json({ error: "fighter_not_found" });
      return undefined;
    }
    fighterId = fighter.id;
  }
  return {
    kind: input.kind,
    sparring: input.sparring,
    fighterId,
    discipline: input.discipline,
    weightClassKg: input.weightClassKg,
    fightDate: new Date(input.fightDate),
    place: input.place,
    minFights: input.minFights ?? null,
    maxFights: input.maxFights ?? null,
    minWins: input.minWins ?? null,
    maxLosses: input.maxLosses ?? null,
    // Un sparring n'est pas rémunéré.
    purse: input.sparring ? null : input.purse || null,
    message: input.message,
  };
}

/** E-mail « nouvelle annonce » envoyé aux comptes d'un club ciblé. */
function mailAnnouncement(clubId: string, a: { id: string; sparring: boolean; weightClassKg: number; fightDate: Date; place: string }, clubName: string) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  return mailClub(clubId, (l) => {
    const title = pushTitle(l, a, clubName);
    return {
      subject: t(l, "Nouvelle annonce : {title}", { title }),
      title,
      intro: t(l, "Une annonce correspond à vos combattants. Consultez-la et répondez si vous avez un combattant à proposer."),
      details: [
        t(l, a.sparring ? "Date du sparring : {date}" : "Date du combat : {date}", { date: formatDate(l, a.fightDate) }),
        t(l, "Lieu : {place}", { place: a.place }),
      ],
      action: t(l, "Voir l'annonce"),
      url: `${origin}/annonces/${a.id}`,
      footer: t(l, "Vous recevez cet e-mail parce que votre club a des combattants qui correspondent à cette annonce sur FightClubs."),
    };
  });
}

/** E-mail « nouvelle réponse » envoyé aux comptes du club qui a publié l'annonce. */
function mailResponse(
  a: { id: string; clubId: string; sparring: boolean; fightDate: Date; place: string },
  fighter: { firstName: string; lastName: string; weightClassesKg: number[] },
) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const name = `${fighter.firstName} ${fighter.lastName.charAt(0)}.`;
  return mailClub(a.clubId, (l) => ({
    subject: t(l, "Nouvelle réponse à votre annonce : {name}", { name }),
    title: a.sparring ? t(l, "Un club vous propose un sparring") : t(l, "Un club vous propose un combat"),
    intro: creditsEnabled()
      ? t(l, "Un club répond à votre annonce en vous proposant un combattant. Consultez son profil, puis acceptez ou déclinez. Le club et ses coordonnées se débloquent avec 1 crédit.")
      : t(l, "Un club répond à votre annonce en vous proposant un combattant. Consultez son profil, puis acceptez ou déclinez."),
    details: [
      t(l, "Combattant proposé : {name} ({weights})", { name, weights: fighter.weightClassesKg.map((kg) => formatKg(l, kg)).join(" / ") }),
      t(l, a.sparring ? "Date du sparring : {date}" : "Date du combat : {date}", { date: formatDate(l, a.fightDate) }),
      t(l, "Lieu : {place}", { place: a.place }),
    ],
    action: t(l, "Voir la réponse"),
    url: `${origin}/annonces/${a.id}`,
    footer: t(l, "Vous recevez cet e-mail parce qu'un club a répondu à votre annonce sur FightClubs."),
  }));
}

/** Prévient chaque club ciblé (sans attendre : l'envoi ne doit pas retarder la réponse). */
function notifyTargets(
  clubIds: string[],
  a: { id: string; kind: string; sparring: boolean; weightClassKg: number; fightDate: Date; place: string },
  clubName: string,
) {
  for (const clubId of clubIds) {
    void mailAnnouncement(clubId, a, clubName);
    void notifyClub(
      clubId,
      (l) => ({ title: t(l, "Nouvelle annonce"), body: pushTitle(l, a, clubName) }),
      { type: "announcement_received", announcementId: a.id, url: "/notifications?boite=annonces" },
    );
  }
}

/** Nombre de clubs compatibles avec des critères (aperçu dans le formulaire). */
export async function getReach(req: Request, res: Response) {
  const parsed = reachQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  res.json({ clubs: (await compatibleClubIds(req.clubId!, parsed.data)).length });
}

/** Mes annonces : actives ou clôturées (les compteurs des deux onglets sont toujours renvoyés). */
export async function listAnnouncements(req: Request, res: Response) {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  await expireAnnouncements();
  const status = parsed.data.status === "active" ? "ACTIVE" : "CLOSED";
  const [items, active, closed] = await Promise.all([
    prisma.announcement.findMany({
      where: { clubId: req.clubId, status },
      include: announcementInclude,
      orderBy: status === "ACTIVE" ? { fightDate: "asc" } : { closedAt: "desc" },
    }),
    prisma.announcement.count({ where: { clubId: req.clubId, status: "ACTIVE" } }),
    prisma.announcement.count({ where: { clubId: req.clubId, status: "CLOSED" } }),
  ]);
  res.json({ counts: { active, closed }, items: items.map(toAnnouncementDto) });
}

export async function createAnnouncement(req: Request, res: Response) {
  const parsed = announcementInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const data = await toData(req, res, parsed.data);
  if (!data) return;

  const targets = await compatibleClubIds(req.clubId!, data);
  const created = await prisma.announcement.create({
    data: { ...data, clubId: req.clubId!, targets: { create: targets.map((clubId) => ({ clubId })) } },
    include: announcementInclude,
  });
  notifyTargets(targets, created, created.club.name);
  res.status(201).json(toAnnouncementDto(created));
}

/** Mon annonce et les réponses reçues. Les réponses deviennent « vues » (plus « Nouvelle ») après cette lecture. */
export async function getAnnouncement(req: Request, res: Response) {
  await expireAnnouncements();
  const a = await loadOwn(req, res);
  if (!a) return;
  const responses = await prisma.announcementResponse.findMany({
    where: { announcementId: a.id },
    include: { club: { select: { id: true, name: true, city: true } }, fighter: { include: withRelations } },
    orderBy: { createdAt: "desc" },
  });
  await prisma.announcementResponse.updateMany({ where: { announcementId: a.id, seenAt: null }, data: { seenAt: new Date() } });
  const unlocked = await unlockedFighterIds(req.clubId!, responses.map((r) => r.fighterId));

  res.json({
    ...toAnnouncementDto(a),
    responses: responses.map((r) => ({
      id: r.id,
      status: r.status,
      isNew: !r.seenAt,
      createdAt: r.createdAt,
      respondedAt: r.respondedAt,
      proposalId: r.proposalId,
      // Le profil du combattant est visible ; son club l'est seulement une fois le combattant débloqué (crédits).
      unlocked: unlocked.has(r.fighterId),
      club: unlocked.has(r.fighterId) ? r.club : null,
      clubCity: r.club.city,
      fighter: unlocked.has(r.fighterId) ? toFighterDto(r.fighter, a.discipline) : withLockedClub(toFighterDto(r.fighter, a.discipline)),
      compatibility: responseCompatibility(a, r.fighter),
    })),
  });
}

/** Clôturer : les réponses en attente sont déclinées et les clubs qui ont répondu sont prévenus. */
export async function closeAnnouncement(req: Request, res: Response) {
  const parsed = closeSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const a = await loadOwn(req, res);
  if (!a) return;
  if (a.status !== "ACTIVE") return res.status(409).json({ error: "closed" });

  const now = new Date();
  await prisma.$transaction([
    prisma.announcementResponse.updateMany({ where: { announcementId: a.id, status: "PENDING" }, data: { status: "DECLINED", respondedAt: now } }),
    prisma.announcement.update({ where: { id: a.id }, data: { status: "CLOSED", closeReason: parsed.data.reason, closedAt: now } }),
  ]);
  for (const clubId of new Set(a.responses.map((r) => r.clubId))) {
    void notifyClub(clubId, (l) => ({ title: t(l, "Annonce clôturée"), body: pushTitle(l, a, a.club.name) }), { type: "announcement_closed", announcementId: a.id, url: "/notifications?boite=annonces" });
  }
  res.json({ ok: true });
}

async function loadResponse(req: Request, res: Response) {
  const a = await loadOwn(req, res);
  if (!a) return undefined;
  const r = await prisma.announcementResponse.findFirst({
    where: { id: String(req.params.responseId), announcementId: a.id },
    include: { fighter: true },
  });
  if (!r) {
    res.status(404).json({ error: "response_not_found" });
    return undefined;
  }
  if (a.status !== "ACTIVE" || r.status !== "PENDING") {
    res.status(409).json({ error: "already_answered" });
    return undefined;
  }
  return { a, r };
}

/**
 * Accepter une réponse : contact débloqué des deux côtés, annonce clôturée « adversaire trouvé », autres réponses en
 * attente déclinées. Pour une annonce SEEK, une proposition acceptée est créée entre les deux combattants : on réutilise
 * l'écran « Contact débloqué » (confirmation du combat, résultat).
 */
export async function acceptResponse(req: Request, res: Response) {
  const loaded = await loadResponse(req, res);
  if (!loaded) return;
  const { a, r } = loaded;
  const now = new Date();

  const proposalId = await prisma.$transaction(async (tx) => {
    let proposal: { id: string } | null = null;
    if (a.kind === "SEEK" && a.fighterId) {
      proposal = await tx.proposal.create({
        data: {
          fromFighterId: r.fighterId,
          toFighterId: a.fighterId,
          weightClassKg: a.weightClassKg,
          sparring: a.sparring,
          desiredMonth: isoDate(a.fightDate).slice(0, 7),
          status: "ACCEPTED",
          respondedAt: now,
        },
        select: { id: true },
      });
    }
    await tx.announcementResponse.update({ where: { id: r.id }, data: { status: "ACCEPTED", respondedAt: now, proposalId: proposal?.id } });
    await tx.announcementResponse.updateMany({
      where: { announcementId: a.id, status: "PENDING" },
      data: { status: "DECLINED", respondedAt: now },
    });
    await tx.announcement.update({ where: { id: a.id }, data: { status: "CLOSED", closeReason: "FOUND", closedAt: now } });
    return proposal?.id ?? null;
  });

  void notifyClub(
    r.clubId,
    (l) => ({ title: t(l, "Réponse acceptée"), body: t(l, "{club} a accepté {name} : le contact est débloqué.", { club: a.club.name, name: `${r.fighter.firstName} ${r.fighter.lastName.charAt(0)}.` }) }),
    { type: "announcement_accepted", announcementId: a.id, url: proposalId ? `/notifications/${proposalId}` : "/notifications?boite=annonces" },
  );
  for (const clubId of new Set(a.responses.filter((x) => x.clubId !== r.clubId).map((x) => x.clubId))) {
    void notifyClub(clubId, (l) => ({ title: t(l, "Annonce clôturée"), body: pushTitle(l, a, a.club.name) }), { type: "announcement_closed", announcementId: a.id, url: "/notifications?boite=annonces" });
  }
  res.json({ responseId: r.id, proposalId });
}

export async function declineResponse(req: Request, res: Response) {
  const loaded = await loadResponse(req, res);
  if (!loaded) return;
  const { a, r } = loaded;
  await prisma.announcementResponse.update({ where: { id: r.id }, data: { status: "DECLINED", respondedAt: new Date() } });
  void notifyClub(r.clubId, (l) => ({ title: t(l, "Réponse déclinée"), body: pushTitle(l, a, a.club.name) }), { type: "announcement_declined", announcementId: a.id, url: "/notifications?boite=annonces" });
  res.json({ ok: true });
}

/**
 * Coordonnées après acceptation d'une réponse : le club qui a publié voit celles du club qui a répondu, et inversement.
 * Seulement pour ces deux clubs, et seulement si la réponse est acceptée.
 */
export async function getResponseContact(req: Request, res: Response) {
  const r = await prisma.announcementResponse.findFirst({
    where: { id: String(req.params.responseId), announcementId: String(req.params.id) },
    include: { announcement: { include: announcementInclude }, fighter: { include: withRelations } },
  });
  const a = r?.announcement;
  if (!r || !a || (a.clubId !== req.clubId && r.clubId !== req.clubId)) return res.status(404).json({ error: "response_not_found" });
  if (r.status !== "ACCEPTED") return res.status(403).json({ error: "not_accepted" });

  // Le club qui a publié ne reçoit les coordonnées du club qui a répondu qu'après avoir débloqué son combattant.
  if (a.clubId === req.clubId && !(await isOpponentUnlocked(req.clubId, r.fighterId))) return res.status(403).json({ error: "locked" });

  const other = a.clubId === req.clubId ? r.clubId : a.clubId;
  res.json({
    announcement: toAnnouncementDto(a),
    fighter: toFighterDto(r.fighter, a.discipline),
    mine: a.clubId === req.clubId ? "announcer" : "responder",
    ...(await clubContact(other)),
  });
}

/** Annonces reçues : actives et envoyées à mon club, ou auxquelles mon club a répondu ; avec mes réponses. */
export async function listReceived(req: Request, res: Response) {
  await expireAnnouncements();
  const items = await prisma.announcement.findMany({
    where: {
      clubId: { not: req.clubId },
      OR: [{ status: "ACTIVE", targets: { some: { clubId: req.clubId } } }, { responses: { some: { clubId: req.clubId } } }],
    },
    include: {
      ...announcementInclude,
      responses: {
        select: { id: true, status: true, seenAt: true, clubId: true, fighterId: true, proposalId: true, createdAt: true, respondedAt: true },
      },
    },
    orderBy: { fightDate: "asc" },
  });
  res.json(
    items.map((a) => ({
      ...toAnnouncementDto(a),
      // Le nombre de réponses des autres clubs reste privé.
      responseCount: undefined,
      newResponseCount: undefined,
      myResponses: a.responses
        .filter((r) => r.clubId === req.clubId)
        .map(({ id, status, fighterId, proposalId, createdAt, respondedAt }) => ({ id, status, fighterId, proposalId, createdAt, respondedAt })),
    })),
  );
}

/**
 * Répondre à une annonce reçue en proposant un de mes combattants. Le club qui a publié voit son profil, mais pas
 * son club ni ses coordonnées : il les débloque avec des crédits (`unlockOpponent`).
 */
export async function respond(req: Request, res: Response) {
  const parsed = respondSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  await expireAnnouncements();
  const a = await prisma.announcement.findFirst({
    where: { id: String(req.params.id), clubId: { not: req.clubId }, targets: { some: { clubId: req.clubId } } },
    include: { club: { select: { name: true } } },
  });
  if (!a) return res.status(404).json({ error: "announcement_not_found" });
  if (a.status !== "ACTIVE") return res.status(409).json({ error: "closed" });

  const fighter = await prisma.fighter.findFirst({ where: { id: parsed.data.fighterId, clubId: req.clubId, deletedAt: null } });
  if (!fighter) return res.status(404).json({ error: "fighter_not_found" });
  const existing = await prisma.announcementResponse.findUnique({
    where: { announcementId_fighterId: { announcementId: a.id, fighterId: fighter.id } },
  });
  if (existing) return res.status(409).json({ error: "already_responded" });

  const created = await prisma.$transaction(async (tx) => {
    const response = await tx.announcementResponse.create({ data: { announcementId: a.id, clubId: req.clubId!, fighterId: fighter.id } });
    return response;
  });
  void mailResponse(a, fighter);
  void notifyClub(
    a.clubId,
    (l) => ({ title: t(l, "Nouvelle réponse à ton annonce"), body: `${fighter.firstName} ${fighter.lastName.charAt(0)}. · ${pushTitle(l, a, a.club.name)}` }),
    { type: "announcement_response", announcementId: a.id, url: `/annonces/${a.id}` },
  );
  res.status(201).json({ id: created.id, status: created.status, fighterId: created.fighterId, proposalId: null, createdAt: created.createdAt, respondedAt: null });
}
