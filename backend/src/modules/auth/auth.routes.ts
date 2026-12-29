import { Router } from "express";
import { loginEmailLimiter, loginIpLimiter, signupLimiter } from "../../lib/rateLimit.js";
import { requireAuth } from "./session.js";
import { login, logout, me, signupClub } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/signup/club", signupLimiter, signupClub);
authRouter.post("/login", loginIpLimiter, loginEmailLimiter, login);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);
