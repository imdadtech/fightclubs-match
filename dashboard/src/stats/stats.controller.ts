import type { Request, Response } from "express";
import { NoDatasetError } from "./stats.dataset.js";
import { queryStats } from "./stats.queries.js";
import type { Stats } from "./stats.queries.js";
import { statsQuerySchema } from "./stats.schemas.js";

// L'export est quotidien : inutile de relire BigQuery à chaque affichage.
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<number, { at: number; stats: Stats }>();

export async function getStats(req: Request, res: Response) {
  const parsed = statsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "validation" });
    return;
  }
  const { days } = parsed.data;
  const cached = cache.get(days);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    res.json(cached.stats);
    return;
  }
  try {
    const stats = await queryStats(days);
    cache.set(days, { at: Date.now(), stats });
    res.json(stats);
  } catch (err) {
    console.error(err);
    // Tant que le premier export n'est pas arrivé, le jeu de données ou ses tables n'existent pas.
    const noData = err instanceof NoDatasetError || /does not match any table/i.test(String(err));
    res.status(noData ? 404 : 500).json({ error: noData ? "no_data" : "internal" });
  }
}
