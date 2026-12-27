import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { deleteSession, getSheet, getStats, getUsage, listSessions, saveSheet } from "./attendance.controller.js";

export const attendanceRouter = Router();

attendanceRouter.use(requireAuth, requireClub);
attendanceRouter.get("/usage", getUsage);
attendanceRouter.get("/stats", getStats);
attendanceRouter.get("/courses/:courseId/sheet", getSheet);
attendanceRouter.put("/courses/:courseId/sheet", saveSheet);
attendanceRouter.get("/courses/:courseId/sessions", listSessions);
attendanceRouter.delete("/sessions/:sessionId", deleteSession);
