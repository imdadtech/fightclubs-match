/**
 * Requêtes sur l'export Google Analytics vers BigQuery (une table `events_AAAAMMJJ` par jour).
 * Les noms d'événements sont ceux de `frontend/src/lib/analyticsEvents.ts`.
 */
import { BigQuery } from "@google-cloud/bigquery";
import { config } from "../config.js";
import { findDataset } from "./stats.dataset.js";
import type { Dataset } from "./stats.dataset.js";

const bigquery = new BigQuery({ projectId: config.GOOGLE_CLOUD_PROJECT });
// Bornes sur le suffixe : seules les tables de la période sont lues. Le jour en cours n'existe que dans
// `events_intraday_AAAAMMJJ` (export en flux) ; Google supprime cette table quand celle du jour est complète.
const from = `FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE('Europe/Paris'), INTERVAL @days DAY))`;
const to = `FORMAT_DATE('%Y%m%d', CURRENT_DATE('Europe/Paris'))`;
const period = `(_TABLE_SUFFIX BETWEEN ${from} AND ${to}
  OR _TABLE_SUFFIX BETWEEN CONCAT('intraday_', ${from}) AND CONCAT('intraday_', ${to}))`;

async function run<T>(query: string, days: number, { location }: Dataset): Promise<T[]> {
  const [rows] = await bigquery.query({
    query,
    params: { days },
    location,
    // Garde-fou sur la facture : une requête qui lirait plus de 1 Go échoue.
    maximumBytesBilled: String(1024 ** 3),
  });
  return rows as T[];
}

export interface Stats {
  totals: { users: number; views: number };
  daily: { date: string; users: number; views: number }[];
  funnel: { step: string; users: number }[];
  events: { name: string; count: number; users: number }[];
  pages: { path: string; views: number }[];
}

export const FUNNEL = ["sign_up", "fighter_added", "opponent_search", "proposal_sent"];

export async function queryStats(days: number): Promise<Stats> {
  const dataset = await findDataset(bigquery);
  const table = `\`${config.GOOGLE_CLOUD_PROJECT}.${dataset.id}.events_*\``;
  const [totals, daily, funnel, events, pages] = await Promise.all([
    run<Stats["totals"]>(
      `SELECT COUNT(DISTINCT user_pseudo_id) AS users, COUNTIF(event_name = 'page_view') AS views
       FROM ${table} WHERE ${period}`,
      days,
      dataset,
    ),
    run<Stats["daily"][number]>(
      `SELECT FORMAT_DATE('%Y-%m-%d', PARSE_DATE('%Y%m%d', event_date)) AS date,
         COUNT(DISTINCT user_pseudo_id) AS users, COUNTIF(event_name = 'page_view') AS views
       FROM ${table} WHERE ${period} GROUP BY date ORDER BY date`,
      days,
      dataset,
    ),
    // Entonnoir ordonné : chaque étape compte les personnes l'ayant faite après la précédente.
    run<Record<string, number>>(
      `WITH e AS (SELECT user_pseudo_id AS u, event_name AS n, event_timestamp AS ts FROM ${table} WHERE ${period}),
       s0 AS (SELECT u, MIN(ts) AS ts FROM e WHERE n = '${FUNNEL[0]}' GROUP BY u),
       ${FUNNEL.slice(1)
         .map(
           (name, i) =>
             `s${i + 1} AS (SELECT e.u, MIN(e.ts) AS ts FROM e JOIN s${i} USING (u) WHERE e.n = '${name}' AND e.ts >= s${i}.ts GROUP BY e.u)`,
         )
         .join(",\n")}
       SELECT ${FUNNEL.map((_, i) => `(SELECT COUNT(*) FROM s${i}) AS c${i}`).join(", ")}`,
      days,
      dataset,
    ),
    run<Stats["events"][number]>(
      `SELECT event_name AS name, COUNT(*) AS count, COUNT(DISTINCT user_pseudo_id) AS users
       FROM ${table} WHERE ${period}
         AND event_name NOT IN ('page_view', 'session_start', 'first_visit', 'user_engagement', 'scroll')
       GROUP BY name ORDER BY count DESC LIMIT 30`,
      days,
      dataset,
    ),
    run<Stats["pages"][number]>(
      `SELECT REGEXP_EXTRACT(
           (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_location'),
           r'^https?://[^/]+([^?#]*)') AS path,
         COUNT(*) AS views
       FROM ${table} WHERE ${period} AND event_name = 'page_view'
       GROUP BY path ORDER BY views DESC LIMIT 10`,
      days,
      dataset,
    ),
  ]);
  return {
    totals: totals[0] ?? { users: 0, views: 0 },
    daily,
    funnel: FUNNEL.map((step, i) => ({ step, users: funnel[0]?.[`c${i}`] ?? 0 })),
    events,
    pages,
  };
}
