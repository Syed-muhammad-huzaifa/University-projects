#!/usr/bin/env node
/**
 * Builds (and optionally tests) the C++ engine without needing `make`.
 *
 *   node scripts/build-engine.mjs          # build cli + bridge + tests
 *   node scripts/build-engine.mjs --test   # build, then run the C++ test suites
 *   node scripts/build-engine.mjs --if-missing   # build only when the bridge .exe does not exist yet
 *
 * Requires g++ (MinGW-w64 / MSYS2 on Windows, any g++ on Linux/macOS).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const engineDir = path.resolve(here, "..", "..", "cpp-engine");
const binDir = path.join(engineDir, "bin");
const ext = process.platform === "win32" ? ".exe" : "";
const runTests = process.argv.includes("--test");
const onlyIfMissing = process.argv.includes("--if-missing");

// Already built (for example copied from another laptop)? Then do nothing.
if (onlyIfMissing && fs.existsSync(path.join(binDir, `foodloop_bridge${ext}`))) {
  process.exit(0);
}
// Static linking on Windows: the .exe then runs on any laptop, with no MinGW DLLs needed.
const linkFlags = process.platform === "win32" ? ["-static"] : [];

const CORE = ["src/core/ScoringEngine.cpp", "src/core/FoodLoopSystem.cpp"];
const TARGETS = [
  { name: "foodloop_tests", main: "tests/test_dsa.cpp" },
  { name: "foodloop_cli", main: "src/main_console.cpp" },
  { name: "foodloop_bridge", main: "src/main_bridge.cpp" },
];

fs.mkdirSync(binDir, { recursive: true });

for (const target of TARGETS) {
  const out = path.join("bin", `${target.name}${ext}`);
  const args = ["-std=c++17", "-Wall", "-Wextra", "-O2", "-Iinclude", ...CORE, target.main, ...linkFlags, "-o", out];
  console.log(`> g++ ${args.join(" ")}`);
  const result = spawnSync("g++", args, { cwd: engineDir, stdio: "inherit" });
  if (result.error) {
    console.error(`\nCould not run g++: ${result.error.message}\nInstall MinGW-w64/MSYS2 (Windows) or build-essential (Linux).`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`\nBuild failed for ${target.name}.`);
    process.exit(result.status ?? 1);
  }
}

console.log("\nEngine built successfully.");

if (runTests) {
  const result = spawnSync(path.join(binDir, `foodloop_tests${ext}`), [], {
    cwd: engineDir,
    stdio: "inherit",
  });
  process.exit(result.status ?? 1);
}
