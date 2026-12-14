import { NextRequest, NextResponse } from "next/server";
import { isAdminPost, isEditorialId, sessionCookie } from "../../../lib/admin-policy";
import { adminEnabled } from "../../../lib/admin-session";
import { mutateListing } from "../../../lib/editorial-listings";

export async function POST(request: NextRequest) {
  if (!adminEnabled()) return new Response("Administration is unavailable.", { status: 404 });
  if (!isAdminPost(request.headers)) return new Response("Request forbidden.", { status: 403 });

  const body = await request.text();
  if (body.length > 128_000) return new Response("Listing data is too large.", { status: 400 });

  const form = new URLSearchParams(body);
  const action = form.get("action");
  const returnTo = form.get("returnTo");
  const id = form.get("id") ?? "";
  const origin = request.headers.get("origin")!;
  const useFeedback = returnTo === "dashboard" || returnTo === "editor";
  const editorPath = returnTo === "editor" && isEditorialId(id) ? `/admin/listings/${id}` : "/admin";

  function feedback(path: string, notice: string) {
    const url = new URL(path, origin);
    url.searchParams.set("notice", notice);
    return NextResponse.redirect(url, 303);
  }

  try {
    const result = await mutateListing(request.cookies.get(sessionCookie)?.value, form);
    switch (result.status) {
      case 303: {
        const notice = action === "create" ? "created" : action === "edit" ? "saved" : action === "publish" ? "published" : "withdrawn";
        const target = action !== "create" && returnTo === "dashboard" ? "/admin" : `/admin/listings/${result.id}`;
        return feedback(target, notice);
      }
      case 400:
        return useFeedback ? feedback(editorPath, "invalid") : new Response("Invalid listing data or missing withdrawal confirmation.", { status: 400 });
      case 404:
        return useFeedback ? feedback("/admin", "missing") : new Response("Editorial listing unavailable.", { status: 404 });
      case 403:
        return new Response("Editor access required. Sign in again to continue.", { status: 403 });
    }
  } catch {
    return useFeedback ? feedback("/admin", "unavailable") : new Response("Administration is temporarily unavailable.", { status: 503 });
  }
}
