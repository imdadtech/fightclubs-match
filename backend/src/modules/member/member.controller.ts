import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { archiveMemberSchema, createMemberSchema, importFightersSchema, updateMemberSchema } from "./member.schemas.js";

const withRelations = { fighter: true, courses: { where: { archivedAt: null }, select: { id: true } } } as const;

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

/** Fiches combattants du club qui ne sont encore reliées à aucun adhérent. */
const freeFighters = (clubId: string, ids?: string[]) =>
  prisma.fighter.findMany({
    where: { clubId, deletedAt: null, member: null, ...(ids && { id: { in: ids } }) },
    select: { id: true, firstName: true, lastName: true },
    orderBy: { firstName: "asc" },
  });

/** Les cours demandés, limités à ceux du club. */
const clubCourses = async (clubId: string, ids: string[]) =>
  (await prisma.course.findMany({ where: { clubId, archivedAt: null, id: { in: ids } }, select: { id: true } }));

export async function listMembers(req: Request, res: Response) {
  const members = await prisma.member.findMany({
    where: { clubId: req.clubId },
    include: withRelations,
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  res.json(
    members.map((m) => {
      // Fiche supprimée par le club : la personne reste adhérente, sans le statut de combattant.
      const fighter = m.fighter && !m.fighter.deletedAt ? m.fighter : null;
      return {
        id: m.id,
        firstName: fighter?.firstName ?? m.firstName,
        lastName: fighter?.lastName ?? m.lastName,
        fighterId: fighter?.id ?? null,
        courseIds: m.courses.map((c) => c.id),
        weightKg: fighter ? null : m.weightKg,
        archived: m.archivedAt !== null,
      };
    }),
  );
}

export async function listImportableFighters(req: Request, res: Response) {
  res.json(await freeFighters(req.clubId!));
}

export async function createMember(req: Request, res: Response) {
  const parsed = createMemberSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { firstName, lastName, courseIds, fighterId, weightKg } = parsed.data;
  const clubId = req.clubId!;
  const fighter = fighterId ? (await freeFighters(clubId, [fighterId]))[0] : undefined;
  if (fighterId && !fighter) return res.status(404).json({ error: "fighter_not_found" });
  const member = await prisma.member.create({
    data: {
      clubId,
      firstName: fighter?.firstName ?? firstName,
      lastName: fighter?.lastName ?? lastName,
      fighterId: fighter?.id,
      weightKg: fighter ? null : weightKg,
      courses: { connect: await clubCourses(clubId, courseIds) },
    },
  });
  res.status(201).json({ id: member.id });
}

/** Ajoute des combattants du club à la liste des adhérents. */
export async function importFighters(req: Request, res: Response) {
  const parsed = importFightersSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const clubId = req.clubId!;
  const fighters = await freeFighters(clubId, parsed.data.fighterIds);
  const courses = await clubCourses(clubId, parsed.data.courseIds);
  await prisma.$transaction(
    fighters.map((f) =>
      prisma.member.create({
        data: { clubId, fighterId: f.id, firstName: f.firstName, lastName: f.lastName, courses: { connect: courses } },
      }),
    ),
  );
  res.status(201).json({ created: fighters.length });
}

export async function updateMember(req: Request, res: Response) {
  const parsed = updateMemberSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const clubId = req.clubId!;
  const id = String(req.params.id);
  const existing = await prisma.member.findFirst({ where: { id, clubId } });
  if (!existing) return res.status(404).json({ error: "member_not_found" });

  const { firstName, lastName, courseIds, fighterId, weightKg } = parsed.data;
  let fighter: { id: string; firstName: string; lastName: string } | undefined;
  if (fighterId) {
    fighter =
      fighterId === existing.fighterId
        ? ((await prisma.fighter.findFirst({ where: { id: fighterId, clubId, deletedAt: null } })) ?? undefined)
        : (await freeFighters(clubId, [fighterId]))[0];
    if (!fighter) return res.status(404).json({ error: "fighter_not_found" });
  }
  await prisma.member.update({
    where: { id },
    data: {
      firstName: fighter?.firstName ?? firstName,
      lastName: fighter?.lastName ?? lastName,
      fighterId: fighter?.id ?? null,
      // Relié à une fiche, le poids saisi est gardé au cas où elle serait déliée.
      weightKg: fighter ? undefined : weightKg,
      courses: { set: await clubCourses(clubId, courseIds) },
    },
  });
  res.status(204).end();
}

export async function archiveMember(req: Request, res: Response) {
  const parsed = archiveMemberSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { count } = await prisma.member.updateMany({
    where: { id: String(req.params.id), clubId: req.clubId },
    data: { archivedAt: parsed.data.archived ? new Date() : null },
  });
  if (!count) return res.status(404).json({ error: "member_not_found" });
  res.status(204).end();
}
