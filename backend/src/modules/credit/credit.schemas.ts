import { z } from "zod";

export const checkoutSchema = z.object({ packId: z.string().min(1) });

export const confirmSchema = z.object({ sessionId: z.string().min(1).max(255) });
