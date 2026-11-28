-- Retrait de la discipline MMA : nettoyage des données existantes, puis de l'enum.

-- Clubs : on retire MMA de la liste de leurs disciplines.
UPDATE "Club" SET "disciplines" = array_remove("disciplines", 'MMA') WHERE 'MMA' = ANY("disciplines");

-- Combattants : on supprime leur palmarès MMA.
DELETE FROM "FighterRecord" WHERE "discipline" = 'MMA';

-- Combats : un résultat saisi en MMA perd sa discipline.
UPDATE "Proposal" SET "resultDiscipline" = NULL WHERE "resultDiscipline" = 'MMA';

-- AlterEnum
BEGIN;
CREATE TYPE "Discipline_new" AS ENUM ('BOXE_ANGLAISE', 'MUAY_THAI', 'KICK_BOXING', 'K1');
ALTER TABLE "Club" ALTER COLUMN "disciplines" TYPE "Discipline_new"[] USING ("disciplines"::text::"Discipline_new"[]);
ALTER TABLE "Proposal" ALTER COLUMN "resultDiscipline" TYPE "Discipline_new" USING ("resultDiscipline"::text::"Discipline_new");
ALTER TABLE "FighterRecord" ALTER COLUMN "discipline" TYPE "Discipline_new" USING ("discipline"::text::"Discipline_new");
ALTER TYPE "Discipline" RENAME TO "Discipline_old";
ALTER TYPE "Discipline_new" RENAME TO "Discipline";
DROP TYPE "public"."Discipline_old";
COMMIT;
