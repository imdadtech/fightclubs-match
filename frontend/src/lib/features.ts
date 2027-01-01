import { api } from "./api";

/** Feature flags de l'API (voir `backend/src/modules/feature/`). */
export interface Features {
  credits: boolean;
}

const DISABLED: Features = { credits: false };
let pending: Promise<Features> | undefined;

/** Une seule requête par chargement de page ; en cas d'échec, tout reste masqué et on réessaiera. */
export const getFeatures = () =>
  (pending ??= api<Features>("/features").catch(() => {
    pending = undefined;
    return DISABLED;
  }));
