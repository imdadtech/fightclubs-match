// Donne (ou retire avec `--revoke`) le droit d'administrer le mur d'actualité à un compte existant.
// Usage : npm run admin:set -- prenom@exemple.fr [--revoke]
// En production : DATABASE_URL=<chaîne Neon> npm run admin:set -- …
import "dotenv/config";
import { prisma } from "../src/db/prisma.js";

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const isAdmin = !args.includes("--revoke");
if (!email) throw new Error("Usage : npm run admin:set -- <e-mail> [--revoke]");

const { count } = await prisma.user.updateMany({ where: { email }, data: { isAdmin } });
if (count === 0) {
  console.error("Aucun compte avec cette adresse.");
  process.exitCode = 1;
} else {
  console.log(isAdmin ? "Droit administrateur accordé." : "Droit administrateur retiré.");
}
await prisma.$disconnect();
