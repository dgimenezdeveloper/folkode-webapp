const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const dotenv = require('dotenv');

const raizBackend = resolve(__dirname, '..');

// Carga .env.test si existe y luego .env, sin pisar variables ya definidas (CI / devcontainer).
const envTest = resolve(raizBackend, '.env.test');
if (existsSync(envTest)) {
  dotenv.config({ path: envTest, override: false, quiet: true });
}

const env = resolve(raizBackend, '.env');
if (existsSync(env)) {
  dotenv.config({ path: env, override: false, quiet: true });
}

// Si hay TEST_DATABASE_URL, las pruebas la usan como DATABASE_URL para no tocar desarrollo.
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}