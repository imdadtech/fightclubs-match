-- Les affiches quittent la base pour Google Cloud Storage : la base ne garde que le nom du fichier.
ALTER TABLE "ClubEvent" DROP COLUMN "poster",
ADD COLUMN "posterKey" TEXT;
