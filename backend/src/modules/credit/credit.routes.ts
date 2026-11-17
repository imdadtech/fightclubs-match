import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { confirmCheckout, createCheckout, getCredits, getHistory, stripeWebhook } from "./credit.controller.js";

export const creditRouter = Router();

// Appelé par Stripe, sans session : authentifié par la signature. Son corps brut est lu dans `index.ts`.
creditRouter.post("/webhook", stripeWebhook);

creditRouter.get("/", requireAuth, requireClub, getCredits);
creditRouter.get("/history", requireAuth, requireClub, getHistory);
creditRouter.post("/checkout", requireAuth, requireClub, createCheckout);
creditRouter.post("/checkout/confirm", requireAuth, requireClub, confirmCheckout);
