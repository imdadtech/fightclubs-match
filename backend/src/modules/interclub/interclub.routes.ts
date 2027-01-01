import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import {
  addBoxer,
  createInterclub,
  createSparring,
  deleteBoxer,
  deleteInterclub,
  getInterclub,
  listBoxerCandidates,
  listCandidates,
  listInterclubs,
  listSparrings,
  refreshSparrings,
  searchClubs,
  updateBoxer,
  updateInterclub,
  updateSparring,
  validateSparrings,
} from "./interclub.controller.js";

export const interclubRouter = Router();

interclubRouter.use(requireAuth, requireClub);
interclubRouter.get("/", listInterclubs);
interclubRouter.post("/", createInterclub);
interclubRouter.get("/clubs", searchClubs);
interclubRouter.get("/:id", getInterclub);
interclubRouter.patch("/:id", updateInterclub);
interclubRouter.delete("/:id", deleteInterclub);
interclubRouter.post("/:id/boxers", addBoxer);
interclubRouter.patch("/:id/boxers/:boxerId", updateBoxer);
interclubRouter.delete("/:id/boxers/:boxerId", deleteBoxer);
interclubRouter.get("/:id/boxers/:boxerId/candidates", listBoxerCandidates);
interclubRouter.get("/:id/sparrings", listSparrings);
interclubRouter.post("/:id/sparrings", createSparring);
interclubRouter.post("/:id/sparrings/refresh", refreshSparrings);
interclubRouter.post("/:id/sparrings/validate", validateSparrings);
interclubRouter.patch("/:id/sparrings/:sparringId", updateSparring);
interclubRouter.get("/:id/sparrings/:sparringId/candidates", listCandidates);
