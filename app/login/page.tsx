import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

// Mã lý do do /auth/callback đặt (không hiện chữ lấy từ URL, tránh bị lợi dụng để lừa người đọc)
const ERRORS: Record<string, string> = {
  expired: "That sign-in link has expired or was already used. Please request a new one.",
  cancelled: "Sign-in was cancelled. Please try again.",
  provider: "Google or Apple could not complete the sign-in. Please try again in a moment, or use email instead.",
  session:
    "Sign-in could not be completed in this browser. Open the link in the same browser where you asked for it, then try again.",
};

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
        {error ? <p className="err" role="alert">{Object.hasOwn(ERRORS, error) ? ERRORS[error] : ERRORS.session}</p> : null}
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
