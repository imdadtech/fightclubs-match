import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { courseSchema } from "./course.schemas.js";

/** Cours du club, avec le nombre d'inscrits et de séances dont l'appel est fait. */
export async function listCourses(req: Request, res: Response) {
  const courses = await prisma.course.findMany({
    where: { clubId: req.clubId, archivedAt: null },
    include: { _count: { select: { sessions: true, members: { where: { archivedAt: null } } } } },
    orderBy: { createdAt: "asc" },
  });
  res.json(courses.map((c) => ({ id: c.id, name: c.name, memberCount: c._count.members, sessionCount: c._count.sessions })));
}

export async function createCourse(req: Request, res: Response) {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const course = await prisma.course.create({ data: { name: parsed.data.name, clubId: req.clubId! } });
  res.status(201).json({ id: course.id });
}

export async function renameCourse(req: Request, res: Response) {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const { count } = await prisma.course.updateMany({
    where: { id: String(req.params.id), clubId: req.clubId, archivedAt: null },
    data: { name: parsed.data.name },
  });
  if (!count) return res.status(404).json({ error: "course_not_found" });
  res.status(204).end();
}

/** Suppression : le cours est archivé, ses séances restent dans les statistiques. */
export async function deleteCourse(req: Request, res: Response) {
  const { count } = await prisma.course.updateMany({
    where: { id: String(req.params.id), clubId: req.clubId, archivedAt: null },
    data: { archivedAt: new Date() },
  });
  if (!count) return res.status(404).json({ error: "course_not_found" });
  res.status(204).end();
}
