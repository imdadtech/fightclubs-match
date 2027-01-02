import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { getParticipation, getRoster, listInvitations, updateParticipation } from "./lineup.controller.js";

export const lineupRouter = Router();

lineupRouter.use(requireAuth, requireClub);
lineupRouter.get("/", listInvitations);
lineupRouter.get("/roster", getRoster);
lineupRouter.get("/:participantId", getParticipation);
lineupRouter.put("/:participantId", updateParticipation);
