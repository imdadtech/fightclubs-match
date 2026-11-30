import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import {
  acceptResponse,
  closeAnnouncement,
  createAnnouncement,
  declineResponse,
  getAnnouncement,
  getReach,
  getResponseContact,
  listAnnouncements,
  listReceived,
  respond,
  updateAnnouncement,
} from "./announcement.controller.js";

export const announcementRouter = Router();

announcementRouter.use(requireAuth, requireClub);
// Mes annonces
announcementRouter.get("/", listAnnouncements);
announcementRouter.post("/", createAnnouncement);
announcementRouter.get("/reach", getReach);
// Annonces reçues d'autres clubs
announcementRouter.get("/received", listReceived);
announcementRouter.get("/:id", getAnnouncement);
announcementRouter.put("/:id", updateAnnouncement);
announcementRouter.post("/:id/close", closeAnnouncement);
announcementRouter.post("/:id/responses", respond);
announcementRouter.post("/:id/responses/:responseId/accept", acceptResponse);
announcementRouter.post("/:id/responses/:responseId/decline", declineResponse);
announcementRouter.get("/:id/responses/:responseId/contact", getResponseContact);
