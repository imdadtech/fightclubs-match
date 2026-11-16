import { z } from "zod";

export const registerTokenSchema = z.object({ fcmToken: z.string().min(1).max(4096) });
