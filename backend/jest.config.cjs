// Los .js de src/ son ESM y se ejecutan sin transformar (ver el script "test").
module.exports = {
  testEnvironment: "node",
  transform: { "^.+\\.ts$": "ts-jest" },
  setupFiles: ["<rootDir>/tests/setup-env.cjs"],
  // En CI (`CI=true`) el umbral se exige con `npm test`; en local, con `npm run test:coverage`.
  collectCoverage: Boolean(process.env.CI),
  collectCoverageFrom: ["src/**/*.js"],
  coverageThreshold: {
    global: {
      lines: 60,
      statements: 60,
      functions: 60,
      branches: 60,
    },
  },
};
