-- Le type « Autre » disparaît : un événement est un gala, un tournoi ou un stage.
-- Aucun événement « Autre » n'existe en production ; ailleurs ils deviennent des stages.
UPDATE "ClubEvent" SET "type" = 'STAGE' WHERE "type" = 'OTHER';

ALTER TYPE "EventType" RENAME TO "EventType_old";
CREATE TYPE "EventType" AS ENUM ('GALA', 'TOURNAMENT', 'STAGE');
ALTER TABLE "ClubEvent" ALTER COLUMN "type" TYPE "EventType" USING ("type"::text::"EventType");
DROP TYPE "EventType_old";
