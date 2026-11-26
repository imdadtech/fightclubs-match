-- Interclub : un boxeur peut rencontrer plusieurs adversaires. Le même duel n'existe qu'une fois.
DROP INDEX "Sparring_boxerAId_key";
DROP INDEX "Sparring_boxerBId_key";
CREATE UNIQUE INDEX "Sparring_boxerAId_boxerBId_key" ON "Sparring"("boxerAId", "boxerBId");
CREATE INDEX "Sparring_boxerBId_idx" ON "Sparring"("boxerBId");
