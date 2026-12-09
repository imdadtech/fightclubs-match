-- Un événement peut concerner plusieurs disciplines : la colonne unique devient une liste.
ALTER TABLE "ClubEvent" ADD COLUMN "disciplines" "Discipline"[] DEFAULT ARRAY[]::"Discipline"[];

UPDATE "ClubEvent" SET "disciplines" = ARRAY["discipline"] WHERE "discipline" IS NOT NULL;

ALTER TABLE "ClubEvent" DROP COLUMN "discipline";
