const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const backendDir = path.resolve(__dirname, "..");
const databasePath = path.join(backendDir, "test.db");
const env = {
  ...process.env,
  DATABASE_URL: "file:../test.db",
  JWT_SECRET: "integration-test-secret-that-is-long-enough",
  NODE_ENV: "test",
};

function runNodeScript(script, args) {
  execFileSync(process.execPath, [script, ...args], {
    cwd: backendDir,
    env,
    stdio: "inherit",
  });
}

function cleanTestDatabase() {
  for (const suffix of ["", "-journal", "-shm", "-wal"]) {
    const file = `${databasePath}${suffix}`;
    if (fs.existsSync(file)) fs.rmSync(file, { force: true });
  }
}

try {
  cleanTestDatabase();
  runNodeScript(path.join(backendDir, "node_modules", "prisma", "build", "index.js"), ["generate", "--schema", "prisma/schema.sqlite.prisma"]);
  runNodeScript(path.join(backendDir, "node_modules", "prisma", "build", "index.js"), ["db", "push", "--schema", "prisma/schema.sqlite.prisma"]);
  runNodeScript(path.join(backendDir, "node_modules", "jest", "bin", "jest.js"), ["--runInBand"]);
} finally {
  cleanTestDatabase();
}
