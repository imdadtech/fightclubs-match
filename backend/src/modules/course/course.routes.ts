import { Router } from "express";
import { requireAuth, requireClub } from "../auth/session.js";
import { createCourse, deleteCourse, listCourses, renameCourse } from "./course.controller.js";

export const courseRouter = Router();

courseRouter.use(requireAuth, requireClub);
courseRouter.get("/", listCourses);
courseRouter.post("/", createCourse);
courseRouter.put("/:id", renameCourse);
courseRouter.delete("/:id", deleteCourse);
