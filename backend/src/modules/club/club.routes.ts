import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { getMyClub, updateMyClub } from "./club.controller.js";

export const clubRouter = Router();

clubRouter.use(requireAuth, requireClub);
clubRouter.get("/me", getMyClub);
clubRouter.put("/me", updateMyClub);
