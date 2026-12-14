import { NextRequest, NextResponse } from "next/server";
import { isAdminPost, sessionCookie, sessionSeconds } from "../../../lib/admin-policy";
import { adminEnabled, endEditorSession, startEditorSession } from "../../../lib/admin-session";

export async function POST(request: NextRequest) {
  if (!adminEnabled()) return new Response("Administration is unavailable.", { status: 404 });
  if (!isAdminPost(request.headers)) return new Response("Request forbidden.", { status: 403 });

  const origin = request.headers.get("origin") ?? "";
  const body = await request.text();
  if (body.length > 4000) return new Response("Invalid request.", { status: 400 });
  const form = new URLSearchParams(body);
  const oldToken = request.cookies.get(sessionCookie)?.value;
  const cookieOptions = { path: "/admin", httpOnly: true, sameSite: "strict", secure: origin.startsWith("https:") } as const;

  try {
    if (form.get("action") === "logout") {
      await endEditorSession(oldToken);
      const response = NextResponse.redirect(new URL("/admin/login", origin), 303);
      response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
      return response;
    }
    if (form.get("action") !== "login") return new Response("Invalid request.", { status: 400 });

    const token = await startEditorSession(form.get("email")?.trim() ?? "", form.get("password") ?? "");
    if (!token) return NextResponse.redirect(new URL("/admin/login?failed=1", origin), 303);

    await endEditorSession(oldToken);
    const response = NextResponse.redirect(new URL("/admin", origin), 303);
    response.cookies.set(sessionCookie, token, { ...cookieOptions, maxAge: sessionSeconds });
    return response;
  } catch {
    return new Response("Administration is temporarily unavailable.", { status: 503 });
  }
}
