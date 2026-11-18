import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { createFighter, deleteFighter, getOwnFighter, listOwnFighters, updateFighter } from "./fighter.controller.js";

export const fighterRouter = Router();

fighterRouter.use(requireAuth, requireClub);
fighterRouter.get("/", listOwnFighters);
fighterRouter.post("/", createFighter);
fighterRouter.get("/:id", getOwnFighter);
fighterRouter.put("/:id", updateFighter);
fighterRouter.delete("/:id", deleteFighter);
