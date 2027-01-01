import type { Request, Response } from "express";
import { creditsEnabled } from "./feature.flags.js";

export function getFeatures(_req: Request, res: Response) {
  res.json({ credits: creditsEnabled() });
}
