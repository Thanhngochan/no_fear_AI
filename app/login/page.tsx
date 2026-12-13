import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <div className="band">
      <article className="narrow">
        <h1>Sign in</h1>
        <p className="meta">No password needed. Reading is open to everyone; signing in lets you comment.</p>
        {error ? <p className="err">That sign-in link did not work. Please request a new one.</p> : null}
        {isSupabaseConfigured ? (
          <LoginForm next={safeNextPath(next)} />
        ) : (
          <div className="box">
            <p className="lead">Sign-in turns on after you connect Supabase (see README).</p>
          </div>
        )}
      </article>
    </div>
  );
}
