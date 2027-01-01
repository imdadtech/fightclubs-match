import { Router } from "express";
import { requireAllowedUser } from "../auth.js";
import { getStats } from "./stats.controller.js";

export const statsRouter = Router();

statsRouter.get("/", requireAllowedUser, getStats);
