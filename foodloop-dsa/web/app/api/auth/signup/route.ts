import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  registerUser,
  SESSION_COOKIE_NAME,
  type UserRole,
} from "@/lib/auth";
import { runCppBridge } from "@/lib/cppBridge";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: UserRole;
      area?: string;
      organizationName?: string;
    };

    const role: UserRole =
      body.role === "partner" || body.role === "ngo" ? body.role : "customer";

    // A new store or shelter cannot take the name of one that already exists.
    if (role !== "customer") {
      const wanted = (body.organizationName || "").trim().toLowerCase();
      const snap = await runCppBridge(["--action", "snapshot"]).catch(() => null);
      const taken =
        wanted &&
        snap &&
        (role === "partner"
          ? snap.foods.some((f) => f.donor.trim().toLowerCase() === wanted)
          : snap.organizations.some((o) => o.name.trim().toLowerCase() === wanted));
      if (taken) {
        return NextResponse.json(
          { ok: false, message: "That name is already registered. Please use a different name." },
          { status: 400 }
        );
      }
    }

    const result = await registerUser({
      name: body.name || "",
      email: body.email || "",
      password: body.password || "",
      role,
      area: body.area || "Clifton",
      organizationName: body.organizationName || "",
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, message: result.error },
        { status: 400 }
      );
    }

    // If a new NGO signs up, automatically register them in the C++ welfare roster too
    if (role === "ngo" && result.user.organizationName) {
      await runCppBridge([
        "--action",
        "add-org",
        "--name",
        result.user.organizationName,
        "--demand",
        "80",
        "--distance",
        "5.0",
        "--area",
        result.user.area,
      ]).catch((e) => console.error("Could not register NGO in engine:", e));
    }

    const token = createSessionToken(result.user);
    const res = NextResponse.json({ ok: true, user: result.user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      secure: req.nextUrl.protocol === "https:",
    });
    return res;
  } catch (err) {
    console.error("[signup]", err);
    return NextResponse.json(
      { ok: false, message: "Signup failed. Please try again." },
      { status: 500 }
    );
  }
}
