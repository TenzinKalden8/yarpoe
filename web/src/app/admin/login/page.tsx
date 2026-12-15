import { adminEnabled } from "../../../lib/admin-session";

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ failed?: string; unavailable?: string }> }) {
  const { failed, unavailable } = await searchParams;
  return (
    <section className="max-w-md space-y-4 rounded-2xl border border-line bg-white p-6">
      <h1 className="text-3xl font-semibold">Editor sign in</h1>
      {adminEnabled() ? (
        <form method="post" action="/admin/session" className="space-y-4">
          {unavailable && <p role="alert" className="text-red-800">Authentication is temporarily unavailable. Try again shortly.</p>}
          {failed && <p role="alert" className="text-red-800">Sign-in failed. Check your credentials and editor access.</p>}
          <input type="hidden" name="action" value="login" />
          <label className="block font-medium">Email
            <input name="email" type="email" autoComplete="username" required maxLength={254} className="mt-1 block w-full rounded-lg border border-muted p-2" />
          </label>
          <label className="block font-medium">Password
            <input name="password" type="password" autoComplete="current-password" required maxLength={1024} className="mt-1 block w-full rounded-lg border border-muted p-2" />
          </label>
          <button className="rounded-lg bg-forest px-4 py-2 font-semibold text-white">Sign in</button>
        </form>
      ) : <p className="text-muted">Editor sign-in is available in local emulator mode.</p>}
    </section>
  );
}
