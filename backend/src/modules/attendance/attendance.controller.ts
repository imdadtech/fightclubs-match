import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { sheetQuerySchema, sheetSchema, statsQuerySchema } from "./attendance.schemas.js";
import { clubStats, day } from "./attendance.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

const findCourse = (req: Request) =>
  prisma.course.findFirst({ where: { id: String(req.params.courseId), clubId: req.clubId, archivedAt: null } });

const findSession = (courseId: string, date: string, startTime: string) =>
  prisma.trainingSession.findUnique({
    where: { courseId_date_startTime: { courseId, date: new Date(date), startTime } },
    include: { attendances: { include: { member: { include: { fighter: true } } } } },
  });

/**
 * Feuille d'appel d'une séance. Appel pas encore fait : les inscrits du cours, présents par défaut. Appel déjà fait :
 * les personnes notées ; les inscrits arrivés depuis sont signalés (`recorded: false`) sans leur compter d'absence.
 */
export async function getSheet(req: Request, res: Response) {
  const parsed = sheetQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  const course = await findCourse(req);
  if (!course) return res.status(404).json({ error: "course_not_found" });

  const session = await findSession(course.id, parsed.data.date, parsed.data.startTime);
  const enrolled = await prisma.member.findMany({
    where: { clubId: req.clubId, archivedAt: null, courses: { some: { id: course.id } } },
    include: { fighter: true },
  });
  const entry = (member: (typeof enrolled)[number], present: boolean, absenceReason: string | null, recorded: boolean) => {
    const fighter = member.fighter && !member.fighter.deletedAt ? member.fighter : null;
    return {
      memberId: member.id,
      firstName: fighter?.firstName ?? member.firstName,
      lastName: fighter?.lastName ?? member.lastName,
      isFighter: fighter !== null,
      present,
      absenceReason: absenceReason ?? "",
      recorded,
    };
  };
  const recorded = session?.attendances.map((a) => entry(a.member, a.present, a.absenceReason, true)) ?? [];
  const known = new Set(recorded.map((e) => e.memberId));
  const others = enrolled.filter((m) => !known.has(m.id)).map((m) => entry(m, true, null, !session));

  res.json({
    courseName: course.name,
    sessionId: session?.id ?? null,
    entries: [...recorded, ...others].sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, "fr")),
  });
}

/** Valide (ou corrige) l'appel d'une séance. */
export async function saveSheet(req: Request, res: Response) {
  const parsed = sheetSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const course = await findCourse(req);
  if (!course) return res.status(404).json({ error: "course_not_found" });

  const { date, startTime, entries } = parsed.data;
  const session = await findSession(course.id, date, startTime);
  // Seuls les inscrits du cours et les personnes déjà notées à cette séance peuvent figurer dans l'appel.
  const allowed = new Set([
    ...(session?.attendances.map((a) => a.memberId) ?? []),
    ...(await prisma.member.findMany({ where: { clubId: req.clubId, archivedAt: null, courses: { some: { id: course.id } } }, select: { id: true } })).map((m) => m.id),
  ]);
  if (entries.some((e) => !allowed.has(e.memberId))) return res.status(400).json({ error: "member_not_enrolled" });

  const attendances = entries.map((e) => ({
    memberId: e.memberId,
    present: e.present,
    absenceReason: e.present ? null : e.absenceReason || null,
  }));
  await prisma.$transaction(async (tx) => {
    const { id } = await tx.trainingSession.upsert({
      where: { courseId_date_startTime: { courseId: course.id, date: new Date(date), startTime } },
      create: { courseId: course.id, date: new Date(date), startTime },
      update: {},
    });
    await tx.attendance.deleteMany({ where: { sessionId: id } });
    await tx.attendance.createMany({ data: attendances.map((a) => ({ ...a, sessionId: id })) });
  });
  res.status(204).end();
}

/** Le module a-t-il déjà servi ? Compte aussi les appels des cours supprimés. */
export async function getUsage(req: Request, res: Response) {
  const used = await prisma.trainingSession.findFirst({ where: { course: { clubId: req.clubId } }, select: { id: true } });
  res.json({ used: used !== null });
}

/** Derniers appels d'un cours, pour les corriger. */
export async function listSessions(req: Request, res: Response) {
  const course = await findCourse(req);
  if (!course) return res.status(404).json({ error: "course_not_found" });
  const sessions = await prisma.trainingSession.findMany({
    where: { courseId: course.id },
    include: { attendances: { select: { present: true } } },
    orderBy: [{ date: "desc" }, { startTime: "desc" }],
    take: 10,
  });
  res.json(
    sessions.map((s) => ({
      id: s.id,
      date: day(s.date),
      startTime: s.startTime,
      present: s.attendances.filter((a) => a.present).length,
      total: s.attendances.length,
    })),
  );
}

/** Supprime un appel saisi par erreur : la séance ne compte plus. */
export async function deleteSession(req: Request, res: Response) {
  const { count } = await prisma.trainingSession.deleteMany({
    where: { id: String(req.params.sessionId), course: { clubId: req.clubId } },
  });
  if (!count) return res.status(404).json({ error: "session_not_found" });
  res.status(204).end();
}

export async function getStats(req: Request, res: Response) {
  const parsed = statsQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  res.json(await clubStats(req.clubId!, parsed.data.from));
}
