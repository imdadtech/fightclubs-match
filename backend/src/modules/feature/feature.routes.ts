import { Router } from "express";
import { getFeatures } from "./feature.controller.js";

// Public : le front en a besoin avant toute connexion (guide).
export const featureRouter = Router();

featureRouter.get("/", getFeatures);
