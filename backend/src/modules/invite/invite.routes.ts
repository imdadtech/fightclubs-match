import { Router } from "express";
import { inviteLimiter } from "../../lib/rateLimit.js";
import { requireAuth, requireClub } from "../auth/session.js";
import { createInvite, getInvite, submitInvite } from "./invite.controller.js";

export const inviteRouter = Router();

// Côté club (connecté)
inviteRouter.post("/", requireAuth, requireClub, createInvite);

// Côté combattant (public, sans compte : le jeton du lien fait foi)
inviteRouter.get("/:token", inviteLimiter, getInvite);
inviteRouter.post("/:token", inviteLimiter, submitInvite);
