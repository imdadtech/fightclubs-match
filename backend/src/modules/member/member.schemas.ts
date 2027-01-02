import { z } from "zod";

const name = z.string().trim().min(1, "Champ obligatoire.").max(60);
const courseIds = z.array(z.uuid()).max(50);

export const createMemberSchema = z.object({
  firstName: name,
  lastName: name,
  courseIds,
  // Fiche combattant à relier : le nom vient alors de la fiche.
  fighterId: z.uuid().nullish(),
  // Poids d'un loisir, en kg (absent : inchangé). Un compétiteur a ses catégories sur sa fiche combattant.
  weightKg: z.number().positive().max(200).nullish(),
});

export const updateMemberSchema = createMemberSchema;

export const importFightersSchema = z.object({
  fighterIds: z.array(z.uuid()).min(1, "Choisis au moins un combattant.").max(200),
  courseIds,
});

export const archiveMemberSchema = z.object({ archived: z.boolean() });
