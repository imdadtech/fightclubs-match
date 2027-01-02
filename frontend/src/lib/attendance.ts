import { api } from "./api";
import { intlLocale } from "../i18n";

export interface Course {
  id: string;
  name: string;
  memberCount: number;
  /** Séances dont l'appel est fait. */
  sessionCount: number;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  /** Fiche combattant reliée. */
  fighterId: string | null;
  courseIds: string[];
  /** Poids d'un loisir, en kg ; nul s'il n'est pas renseigné ou pour un compétiteur. */
  weightKg: number | null;
  archived: boolean;
}

export interface MemberInput {
  firstName: string;
  lastName: string;
  courseIds: string[];
  fighterId: string | null;
  /** Absent : inchangé ; nul : effacé. */
  weightKg?: number | null;
}

export interface ImportableFighter {
  id: string;
  firstName: string;
  lastName: string;
}

export interface SheetEntry {
  memberId: string;
  firstName: string;
  lastName: string;
  isFighter: boolean;
  present: boolean;
  absenceReason: string;
  /** Faux : inscrit depuis l'appel déjà validé, à ajouter à la main. */
  recorded: boolean;
}

export interface Sheet {
  courseName: string;
  /** Nul tant que l'appel de cette séance n'est pas fait. */
  sessionId: string | null;
  entries: SheetEntry[];
}

export interface PastSession {
  id: string;
  date: string;
  startTime: string;
  present: number;
  total: number;
}

export interface MemberStats {
  id: string;
  firstName: string;
  lastName: string;
  isFighter: boolean;
  archived: boolean;
  courses: { courseId: string; present: number; total: number }[];
  lastSeen: string | null;
  absences: { date: string; courseId: string; courseName: string; reason: string | null }[];
}

export interface Stats {
  courses: { id: string; name: string; sessionCount: number; rate: number | null }[];
  members: MemberStats[];
}

export const listCourses = () => api<Course[]>("/courses");
export const createCourse = (name: string) => api<{ id: string }>("/courses", { method: "POST", body: { name } });
export const renameCourse = (id: string, name: string) => api<void>(`/courses/${id}`, { method: "PUT", body: { name } });
export const deleteCourse = (id: string) => api<void>(`/courses/${id}`, { method: "DELETE" });

export const listMembers = () => api<Member[]>("/members");
export const listImportableFighters = () => api<ImportableFighter[]>("/members/importable-fighters");
export const createMember = (input: MemberInput) => api<{ id: string }>("/members", { method: "POST", body: input });
export const updateMember = (id: string, input: MemberInput) => api<void>(`/members/${id}`, { method: "PUT", body: input });
export const archiveMember = (id: string, archived: boolean) =>
  api<void>(`/members/${id}/archive`, { method: "PUT", body: { archived } });
export const importFighters = (fighterIds: string[], courseIds: string[]) =>
  api<{ created: number }>("/members/from-fighters", { method: "POST", body: { fighterIds, courseIds } });

export const getSheet = (courseId: string, date: string, startTime: string) =>
  api<Sheet>(`/attendance/courses/${courseId}/sheet?${new URLSearchParams({ date, startTime })}`);
export const saveSheet = (courseId: string, date: string, startTime: string, entries: SheetEntry[]) =>
  api<void>(`/attendance/courses/${courseId}/sheet`, {
    method: "PUT",
    body: {
      date,
      startTime,
      entries: entries.map(({ memberId, present, absenceReason }) => ({ memberId, present, absenceReason })),
    },
  });
export const listSessions = (courseId: string) => api<PastSession[]>(`/attendance/courses/${courseId}/sessions`);
export const deleteSession = (id: string) => api<void>(`/attendance/sessions/${id}`, { method: "DELETE" });
export const getUsage = () => api<{ used: boolean }>("/attendance/usage");
export const getStats = (from?: string) => api<Stats>(`/attendance/stats${from ? `?from=${from}` : ""}`);

export type Period = "month" | "season" | "all";

/** Premier jour compté (« 2026-09-01 ») ; la saison sportive commence en septembre. */
export function periodStart(period: Period, today = new Date()): string | undefined {
  if (period === "all") return undefined;
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const [y, m] = period === "month" ? [year, month] : [month >= 9 ? year : year - 1, 9];
  return `${y}-${String(m).padStart(2, "0")}-01`;
}

/** Date locale du jour, au format des champs date. */
export const today = () => new Date().toLocaleDateString("sv-SE");

export const formatDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(intlLocale, { weekday: "short", day: "numeric", month: "long" });

/** « competitors » : adhérents qui ont une fiche combattant ; « leisure » : les autres. */
export type Practice = "all" | "competitors" | "leisure";

export const matchesPractice = (competitor: boolean, practice: Practice) => practice === "all" || competitor === (practice === "competitors");

/** Décompte par pratique, à partir du statut de compétiteur de chaque adhérent. */
export function countByPractice(competitors: boolean[]): Record<Practice, number> {
  const total = competitors.filter(Boolean).length;
  return { all: competitors.length, competitors: total, leisure: competitors.length - total };
}
