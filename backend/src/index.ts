import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { prisma } from "./db/prisma.js";
import { logger } from "./lib/logger.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { creditRouter } from "./modules/credit/credit.routes.js";
import { fighterRouter } from "./modules/fighter/fighter.routes.js";
import { inviteRouter } from "./modules/invite/invite.routes.js";
import { notificationRouter } from "./modules/notification/notification.routes.js";
import { opponentRouter } from "./modules/opponent/opponent.routes.js";
import { proposalRouter } from "./modules/proposal/proposal.routes.js";

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL ?? "http://localhost:5173", credentials: true }));
app.use(cookieParser());
// Stripe signe le corps brut du webhook : il doit être lu avant `express.json()`.
app.use("/credits/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use("/auth", authRouter);
app.use("/credits", creditRouter);
app.use("/fighters", fighterRouter);
app.use("/invites", inviteRouter);
app.use("/notifications", notificationRouter);
app.use("/opponents", opponentRouter);
app.use("/proposals", proposalRouter);

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "up" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => logger.info(`API sur http://localhost:${port}`, { port }));
