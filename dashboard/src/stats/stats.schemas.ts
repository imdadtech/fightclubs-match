import { z } from "zod";

export const statsQuerySchema = z.object({
  days: z.enum(["7", "30", "90"]).default("30").transform(Number),
});
