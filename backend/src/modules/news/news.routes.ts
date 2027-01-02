import express, { Router } from "express";
import { newsLimiter } from "../../lib/rateLimit.js";
import { requireAdmin, requireAuth, requireClub } from "../auth/session.js";
import {
  createClubNews,
  createTeamNews,
  deleteImage,
  deleteNews,
  getImage,
  getNews,
  listAll,
  listMine,
  listNews,
  moderateNews,
  updateNews,
  uploadImage,
} from "./news.controller.js";

export const newsRouter = Router();

// Équipe FightClubs
newsRouter.get("/admin", requireAuth, requireAdmin, listAll);
newsRouter.post("/admin", requireAuth, requireAdmin, createTeamNews);
newsRouter.patch("/admin/:id", requireAuth, requireAdmin, moderateNews);

// Avant `/:id`, qui est public
newsRouter.get("/mine", requireAuth, requireClub, listMine);

// Public : le mur se lit sans compte
newsRouter.get("/", listNews);
newsRouter.get("/:id", getNews);
newsRouter.get("/:id/image", getImage);

// Auteur : le club, ou l'équipe pour ses propres informations (vérifié par le controller)
newsRouter.post("/", requireAuth, requireClub, newsLimiter, createClubNews);
newsRouter.put("/:id", requireAuth, updateNews);
newsRouter.delete("/:id", requireAuth, deleteNews);
newsRouter.put("/:id/image", requireAuth, express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "10mb" }), uploadImage);
newsRouter.delete("/:id/image", requireAuth, deleteImage);
