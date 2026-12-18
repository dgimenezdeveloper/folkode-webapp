// Los .js de src/ son ESM y se ejecutan sin transformar (ver el script "test").
module.exports = {
  testEnvironment: "node",
  transform: { "^.+\\.ts$": "ts-jest" },
};
