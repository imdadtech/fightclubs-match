import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { archiveMember, createMember, importFighters, listImportableFighters, listMembers, updateMember } from "./member.controller.js";

export const memberRouter = Router();

memberRouter.use(requireAuth, requireClub);
memberRouter.get("/", listMembers);
memberRouter.get("/importable-fighters", listImportableFighters);
memberRouter.post("/", createMember);
memberRouter.post("/from-fighters", importFighters);
memberRouter.put("/:id", updateMember);
memberRouter.put("/:id/archive", archiveMember);
