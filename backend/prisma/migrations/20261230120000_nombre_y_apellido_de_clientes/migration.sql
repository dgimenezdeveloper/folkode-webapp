-- Nombre y apellido del cliente por separado (#334).
-- La primera palabra pasa a ser el nombre y el resto, el apellido. Con una sola palabra el
-- apellido queda vacío y se completa a mano: ver prisma/revisar-nombres-clientes.sql.
ALTER TABLE "Client" ADD COLUMN "firstName" TEXT, ADD COLUMN "lastName" TEXT;

UPDATE "Client" AS c
SET "firstName" = split_part(n.limpio, ' ', 1),
    "lastName" = regexp_replace(n.limpio, '^[^ ]+ ?', '')
FROM (
  SELECT "id", btrim(regexp_replace("name", '\s+', ' ', 'g')) AS limpio FROM "Client"
) AS n
WHERE c."id" = n."id";

ALTER TABLE "Client"
  ALTER COLUMN "firstName" SET NOT NULL,
  ALTER COLUMN "lastName" SET NOT NULL,
  DROP COLUMN "name";
