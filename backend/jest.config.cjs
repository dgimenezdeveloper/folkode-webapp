// Los .js de src/ son ESM y se ejecutan sin transformar (ver el script "test").
module.exports = {
  testEnvironment: "node",
  transform: { "^.+\\.ts$": "ts-jest" },
  setupFiles: ["<rootDir>/tests/setup-env.cjs"],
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