import { Router } from "express";
import { interclubCallLimiter } from "../../lib/rateLimit.js";
import { requireAuth, requireClub } from "../auth/session.js";
import {
  acceptResponse,
  closeCall,
  createCall,
  declineResponse,
  getReach,
  listMine,
  listReceived,
  respond,
  updateMySelection,
} from "./interclub-call.controller.js";

export const interclubCallRouter = Router();

interclubCallRouter.use(requireAuth, requireClub);
interclubCallRouter.get("/", listMine);
interclubCallRouter.post("/", interclubCallLimiter, createCall);
interclubCallRouter.get("/reach", getReach);
interclubCallRouter.get("/received", listReceived);
interclubCallRouter.post("/:id/close", closeCall);
interclubCallRouter.put("/:id/responses/mine", updateMySelection);
interclubCallRouter.post("/:id/responses", respond);
interclubCallRouter.post("/:id/responses/:responseId/accept", acceptResponse);
interclubCallRouter.post("/:id/responses/:responseId/decline", declineResponse);
