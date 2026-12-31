-- AlterTable: agregamos columnas primero
ALTER TABLE "User" ADD COLUMN "firstName" TEXT, ADD COLUMN "lastName" TEXT, ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- Migramos los nombres existentes repartiendo primera palabra y resto
UPDATE "User" AS u
SET "firstName" = split_part(n.limpio, ' ', 1),
    "lastName" = regexp_replace(n.limpio, '^[^ ]+ ?', '')
FROM (
  SELECT "id", btrim(regexp_replace(COALESCE("name", ''), '\s+', ' ', 'g')) AS limpio FROM "User"
) AS n
WHERE u."id" = n."id";

-- Fijamos NOT NULL y eliminamos la columna vieja
ALTER TABLE "User"
  ALTER COLUMN "firstName" SET NOT NULL,
  ALTER COLUMN "lastName" SET NOT NULL,
  DROP COLUMN "name";