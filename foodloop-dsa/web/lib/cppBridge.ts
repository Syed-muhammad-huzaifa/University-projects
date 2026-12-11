import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { dbEnabled, loadEngineDataFromDb, saveEngineDataToDb } from "./dbSync";
import type { FoodLoopSnapshot } from "./types";

const execFileAsync = promisify(execFile);

export function getEnginePaths() {
  const projectRoot = path.resolve(process.cwd(), "..");
  const binaryName = process.platform === "win32" ? "foodloop_bridge.exe" : "foodloop_bridge";
  const bridgePath = path.join(projectRoot, "cpp-engine", "bin", binaryName);
  const dataDir = path.join(projectRoot, "data");
  return { projectRoot, bridgePath, dataDir };
}

// The engine loads CSVs -> changes them -> saves them on every call. Two calls at
// the same time would overwrite each other, so every call waits for the previous one.
let queue: Promise<unknown> = Promise.resolve();

export function runCppBridge(args: string[]): Promise<FoodLoopSnapshot> {
  const job = queue.then(() => execBridge(args));
  queue = job.catch(() => undefined);
  return job;
}

const ENGINE_FILES = ["foods.csv", "organizations.csv", "requests.csv", "history.csv", "orders.csv", "meta.txt"];

function readFiles(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of ENGINE_FILES) {
    const file = path.join(dir, f);
    out[f] = fs.existsSync(/*turbopackIgnore: true*/ file) ? fs.readFileSync(/*turbopackIgnore: true*/ file, "utf-8") : "";
  }
  return out;
}

/**
 * With a database: load tables -> run engine -> save changes back to the tables.
 * Without one: the engine works directly on the CSV files in data/.
 */
async function execBridge(args: string[]): Promise<FoodLoopSnapshot> {
  if (!dbEnabled()) return runEngine(args, getEnginePaths().dataDir);

  const workDir = path.join(os.tmpdir(), "foodloop-engine");
  fs.mkdirSync(workDir, { recursive: true });
  let hadData: boolean;
  try {
    hadData = await loadEngineDataFromDb(workDir);
  } catch {
    // A sleeping Neon database can fail the first try; one retry is enough.
    try {
      hadData = await loadEngineDataFromDb(workDir);
    } catch (err) {
      console.error("[db] load failed:", err);
      throw new Error("Could not reach the database. Please try again.");
    }
  }
  // First run on an empty database: start from a clean folder so the engine loads its sample data
  if (!hadData) for (const f of ENGINE_FILES) fs.rmSync(path.join(workDir, f), { force: true });

  const before = readFiles(workDir);
  const result = await runEngine(args, workDir);
  const after = readFiles(workDir);
  // Only the tables that actually changed are written back
  const changed = ENGINE_FILES.filter((f) => after[f] !== before[f]);
  if (!hadData || changed.length > 0) {
    try {
      await saveEngineDataToDb(workDir, hadData ? changed : undefined);
    } catch (err) {
      console.error("[db] save failed:", err);
      throw new Error("Could not save to the database. Please try again.");
    }
  }
  return result;
}

async function runEngine(args: string[], dataDir: string): Promise<FoodLoopSnapshot> {
  const { bridgePath } = getEnginePaths();

  if (!fs.existsSync(/*turbopackIgnore: true*/ bridgePath)) {
    console.error(`C++ bridge not found at ${bridgePath}. Run: npm run engine:build`);
    throw new Error("The C++ engine is not built yet. Run `npm run engine:build`.");
  }

  try {
    const { stdout, stderr } = await execFileAsync(bridgePath, ["--data-dir", dataDir, ...args], {
      timeout: 15000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    });
    if (stderr?.trim()) console.warn("[cpp-bridge stderr]", stderr);
    return JSON.parse(stdout.trim()) as FoodLoopSnapshot;
  } catch (err) {
    console.error("[cpp-bridge] failed:", err);
    throw new Error("The C++ engine failed to respond. Please try again.");
  }
}
