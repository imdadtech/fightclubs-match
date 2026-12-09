import express, { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import {
  createEvent,
  deleteEvent,
  deletePoster,
  getEvent,
  getPoster,
  listFeatured,
  listMine,
  recordImpressions,
  updateEvent,
  uploadPoster,
} from "./event.controller.js";

export const eventRouter = Router();

// Public : la page d'accueil du site affiche les événements mis en avant, sans connexion.
eventRouter.get("/featured", listFeatured);
eventRouter.get("/:id/poster", getPoster);
eventRouter.post("/impressions", recordImpressions);

// Événements du club connecté
eventRouter.use(requireAuth, requireClub);
eventRouter.get("/", listMine);
eventRouter.post("/", createEvent);
eventRouter.get("/:id", getEvent);
eventRouter.put("/:id", updateEvent);
eventRouter.delete("/:id", deleteEvent);
eventRouter.put("/:id/poster", express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "10mb" }), uploadPoster);
eventRouter.delete("/:id/poster", deletePoster);
