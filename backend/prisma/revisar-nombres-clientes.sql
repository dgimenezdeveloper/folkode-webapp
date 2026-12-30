-- Solo lectura. Muestra cómo quedaron repartidos los nombres de clientes (#334).
-- Primero los dudosos: sin apellido, o con más de dos palabras en total.
SELECT
  "id",
  "firstName" AS nombre,
  "lastName" AS apellido,
  "company" AS empresa,
  ("lastName" = '' OR "lastName" LIKE '% %') AS dudoso
FROM "Client"
ORDER BY dudoso DESC, "firstName", "lastName";
