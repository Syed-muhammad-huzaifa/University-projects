import fs from "node:fs";
import { NextResponse } from "next/server";
import { getEnginePaths } from "@/lib/cppBridge";
import { getDbStatus } from "@/lib/dbSync";

export const runtime = "nodejs";

export async function GET() {
  const { bridgePath, dataDir } = getEnginePaths();
  const dbStatus = await getDbStatus();

  return NextResponse.json({
    ok: fs.existsSync(/*turbopackIgnore: true*/ bridgePath),
    cppBridgePresent: fs.existsSync(/*turbopackIgnore: true*/ bridgePath),
    dataDirPresent: fs.existsSync(/*turbopackIgnore: true*/ dataDir),
    dbStatus,
  });
}
