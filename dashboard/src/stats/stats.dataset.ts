/** Jeu de données de l'export Google Analytics : celui de `BQ_DATASET`, sinon le seul « analytics_… » du projet. */
import type { BigQuery } from "@google-cloud/bigquery";
import { config } from "../config.js";

export interface Dataset {
  id: string;
  /** Région du jeu de données, nécessaire pour l'interroger. */
  location: string;
}

/** Pas encore d'export : le jeu de données n'existe pas. */
export class NoDatasetError extends Error {}

let found: Dataset | undefined;

export async function findDataset(bigquery: BigQuery): Promise<Dataset> {
  // Seul un succès est mémorisé : tant que l'export n'est pas arrivé, on cherche à chaque fois.
  if (found) return found;
  const [datasets] = await bigquery.getDatasets();
  const matches = datasets.filter((d) =>
    config.BQ_DATASET ? d.id === config.BQ_DATASET : /^analytics_\d+$/.test(d.id ?? ""),
  );
  if (!matches.length) throw new NoDatasetError("Aucun jeu de données Google Analytics");
  // Plusieurs propriétés exportées : ne pas choisir au hasard.
  if (matches.length > 1) {
    throw new Error(`Plusieurs jeux de données (${matches.map((d) => d.id).join(", ")}) : définir BQ_DATASET`);
  }
  found = { id: matches[0].id!, location: matches[0].location! };
  return found;
}
