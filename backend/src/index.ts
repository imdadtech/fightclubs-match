import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { prisma } from "./db/prisma.js";
import { logger } from "./lib/logger.js";
import { apiLimiter } from "./lib/rateLimit.js";
import { announcementRouter } from "./modules/announcement/announcement.routes.js";
import { attendanceRouter } from "./modules/attendance/attendance.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { clubRouter } from "./modules/club/club.routes.js";
import { courseRouter } from "./modules/course/course.routes.js";
import { creditRouter } from "./modules/credit/credit.routes.js";
import { eventRouter } from "./modules/event/event.routes.js";
import { featureRouter } from "./modules/feature/feature.routes.js";
import { fighterRouter } from "./modules/fighter/fighter.routes.js";
import { lineupRouter } from "./modules/lineup/lineup.routes.js";
import { interclubCallRouter } from "./modules/interclub-call/interclub-call.routes.js";
import { interclubRouter } from "./modules/interclub/interclub.routes.js";
import { inviteRouter } from "./modules/invite/invite.routes.js";
import { memberRouter } from "./modules/member/member.routes.js";
import { newsRouter } from "./modules/news/news.routes.js";
import { notificationRouter } from "./modules/notification/notification.routes.js";
import { opponentRouter } from "./modules/opponent/opponent.routes.js";
import { proposalRouter } from "./modules/proposal/proposal.routes.js";

const app = express();
// Cloud Run place un proxy devant l'API : sans cela, `req.ip` serait la sienne pour tout le monde.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(cors({ origin: process.env.FRONTEND_URL ?? "http://localhost:5173", credentials: true }));
// Après CORS, pour que le front puisse lire la réponse 429.
app.use(apiLimiter);
app.use(cookieParser());
// Stripe signe le corps brut du webhook : il doit être lu avant `express.json()`.
app.use(["/credits/webhook", "/api/credits/webhook"], express.raw({ type: "application/json" }));
app.use(express.json());
// Les routes sont aussi exposées sous `/api` : en prod, Firebase Hosting redirige `/api/**` vers Cloud Run
// (même origine que le front, donc cookie de session « first-party »).
const api = express.Router();
api.use("/announcements", announcementRouter);
api.use("/attendance", attendanceRouter);
api.use("/auth", authRouter);
api.use("/clubs", clubRouter);
api.use("/courses", courseRouter);
api.use("/credits", creditRouter);
api.use("/events", eventRouter);
api.use("/features", featureRouter);
api.use("/fighters", fighterRouter);
api.use("/interclub-calls", interclubCallRouter);
api.use("/lineups", lineupRouter);
api.use("/interclubs", interclubRouter);
api.use("/invites", inviteRouter);
api.use("/members", memberRouter);
api.use("/news", newsRouter);
api.use("/notifications", notificationRouter);
api.use("/opponents", opponentRouter);
api.use("/proposals", proposalRouter);
app.use("/api", api);
app.use(api);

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
