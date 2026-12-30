import { redirect } from "next/navigation";
import { SignInForm } from "@/components/SignInForm";
import { PageHeader } from "@/components/Section";
import { isAdmin, authIsConfigured } from "@/lib/auth";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (await isAdmin()) redirect("/");

  const sp = await searchParams;
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;

  // Only ever return somewhere inside this app. A bare "/" is the fallback, and
  // "//evil.example" is a protocol-relative URL, not a local path.
  const next = raw && /^\/(?!\/)/.test(raw) ? raw : "/";

  return (
    <>
      <PageHeader title="Sign in">Anyone can look around. Only the owner can add and change things.</PageHeader>
      {authIsConfigured() ? (
        <SignInForm next={next} />
      ) : (
        <div className="panel mt-8 max-w-prose p-6">
          <h2 className="title-section">No password is set yet</h2>
          <p className="mt-2 text-dim">
            Generate one, put the printed lines in <code className="font-mono text-sm text-text">.env.local</code>, and restart the server.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-control bg-bg px-4 py-3 font-mono text-sm">npm run set-password</pre>
        </div>
      )}
    </>
  );
}
