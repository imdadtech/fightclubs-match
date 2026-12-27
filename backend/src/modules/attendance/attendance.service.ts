import { prisma } from "../../db/prisma.js";

export const day = (date: Date) => date.toISOString().slice(0, 10);

const rate = (present: number, total: number) => (total ? Math.round((present / total) * 100) : null);

interface MemberStats {
  id: string;
  firstName: string;
  lastName: string;
  isFighter: boolean;
  archived: boolean;
  courses: Map<string, { present: number; total: number }>;
  lastSeen: string | null;
  absences: { date: string; courseId: string; courseName: string; reason: string | null }[];
}

/** Statistiques d'assiduité du club, sur les appels validés depuis `from` (tous si absent). */
export async function clubStats(clubId: string, from?: string) {
  const sessions = await prisma.trainingSession.findMany({
    where: { course: { clubId }, ...(from && { date: { gte: new Date(from) } }) },
    include: { course: true, attendances: { include: { member: { include: { fighter: true } } } } },
    orderBy: [{ date: "desc" }, { startTime: "desc" }],
  });

  const courses = new Map<string, { id: string; name: string; sessionCount: number; present: number; total: number }>();
  const members = new Map<string, MemberStats>();

  for (const session of sessions) {
    const { course } = session;
    const c = courses.get(course.id) ?? { id: course.id, name: course.name, sessionCount: 0, present: 0, total: 0 };
    courses.set(course.id, c);
    c.sessionCount++;
    for (const a of session.attendances) {
      const { member } = a;
      const fighter = member.fighter && !member.fighter.deletedAt ? member.fighter : null;
      const m: MemberStats = members.get(member.id) ?? {
        id: member.id,
        firstName: fighter?.firstName ?? member.firstName,
        lastName: fighter?.lastName ?? member.lastName,
        isFighter: fighter !== null,
        archived: member.archivedAt !== null,
        courses: new Map(),
        lastSeen: null,
        absences: [],
      };
      members.set(member.id, m);
      const mine = m.courses.get(course.id) ?? { present: 0, total: 0 };
      m.courses.set(course.id, mine);
      mine.total++;
      c.total++;
      if (a.present) {
        mine.present++;
        c.present++;
        // Séances triées de la plus récente à la plus ancienne.
        m.lastSeen ??= day(session.date);
      } else {
        m.absences.push({ date: day(session.date), courseId: course.id, courseName: course.name, reason: a.absenceReason });
      }
    }
  }

  return {
    courses: [...courses.values()].map(({ present, total, ...c }) => ({ ...c, rate: rate(present, total) })),
    members: [...members.values()]
      .map((m) => ({ ...m, courses: [...m.courses].map(([courseId, counts]) => ({ courseId, ...counts })) }))
      .sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, "fr")),
  };
}
