ALTER TABLE "InterclubBoxer" ADD COLUMN "sex" "Sex";

-- Les boxeurs repris d'une fiche FightClubs récupèrent son sexe ; les saisies manuelles restent à renseigner.
UPDATE "InterclubBoxer" b SET "sex" = f."sex" FROM "Fighter" f WHERE b."fighterId" = f."id";
