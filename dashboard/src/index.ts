import { fileURLToPath } from "node:url";
import express from "express";
import { config } from "./config.js";
import { statsRouter } from "./stats/stats.routes.js";

const app = express();
app.disable("x-powered-by");
app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));
// Configuration publique de la connexion Google, lue par la page.
app.get("/config", (_req, res) => {
  res.json({ apiKey: config.FIREBASE_API_KEY, authDomain: config.FIREBASE_AUTH_DOMAIN });
});
app.use("/api/stats", statsRouter);

app.listen(config.PORT, () => console.log(`Tableau de bord sur http://localhost:${config.PORT}`));
