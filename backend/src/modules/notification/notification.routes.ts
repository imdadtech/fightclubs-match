import { Router } from "express";
import { requireAuth } from "../auth/session.js";
import { registerToken, unregisterToken } from "./notification.controller.js";

export const notificationRouter = Router();

notificationRouter.use(requireAuth);
notificationRouter.put("/token", registerToken);
notificationRouter.delete("/token", unregisterToken);
