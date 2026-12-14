import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);
  // Đã đăng nhập rồi thì không cần form: quay về trang đang đọc
  if (isSupabaseConfigured && (await getCurrentUser())) redirect(nextPath);
  return (
    <div className="band">
      <article className="narrow">
        <h1>Sign in</h1>
        <p className="meta">No password needed. Reading is open to everyone; signing in lets you comment and post in the forum. You will come back to the page you were on.</p>
        {error ? <p className="err">Sign-in did not finish. The link may have expired or the sign-in was cancelled. Please try again.</p> : null}
        {isSupabaseConfigured ? (
          <LoginForm next={nextPath} />
        ) : (
          <div className="box">
            <p className="lead">Sign-in turns on after you connect Supabase (see README).</p>
          </div>
        )}
      </article>
    </div>
  );
}
