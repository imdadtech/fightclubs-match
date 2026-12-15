-- Écart toléré entre catégories d'âge voisines pour le mariage (0 = même catégorie).
ALTER TABLE "Interclub" ADD COLUMN "maxAgeCategoryGap" INTEGER NOT NULL DEFAULT 0;
