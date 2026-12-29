const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const dotenv = require('dotenv');

// De .env.test y .env solo se toma TEST_DATABASE_URL, sin pisar lo ya definido (CI / devcontainer):
// las claves y la base de desarrollo no entran en las pruebas.
function cargarEntornoDePruebas(raiz, env = process.env) {
  for (const archivo of ['.env.test', '.env']) {
    const ruta = resolve(raiz, archivo);
    if (env.TEST_DATABASE_URL || !existsSync(ruta)) continue;
    const url = dotenv.parse(readFileSync(ruta)).TEST_DATABASE_URL;
    if (url) env.TEST_DATABASE_URL = url;
  }
  // Las pruebas usan la base de pruebas como DATABASE_URL para no tocar desarrollo.
  if (env.TEST_DATABASE_URL) env.DATABASE_URL = env.TEST_DATABASE_URL;
}

module.exports = { cargarEntornoDePruebas };

cargarEntornoDePruebas(resolve(__dirname, '..'));
