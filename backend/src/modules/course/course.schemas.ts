import { z } from "zod";

export const courseSchema = z.object({ name: z.string().trim().min(1, "Champ obligatoire.").max(60) });
