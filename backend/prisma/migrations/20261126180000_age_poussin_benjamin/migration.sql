-- Interclub : catégories d'âge Poussin(e) et Benjamin(e), avant Minime.
ALTER TYPE "AgeCategory" ADD VALUE 'POUSSIN' BEFORE 'MINIME';
ALTER TYPE "AgeCategory" ADD VALUE 'BENJAMIN' BEFORE 'MINIME';
