"use client";
// Đăng nhập không mật khẩu:
//  - Magic link: Supabase gửi email chứa link đăng nhập 1 lần.
//  - OAuth: đăng nhập bằng GitHub/Google (bật provider trong Supabase trước).
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/validation";
import { env } from "@/lib/env";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const callback = `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) return setStatus({ ok: false, text: "Enter a valid email." });

    setSending(true);
    const { error } = await createClient().auth.signInWithOtp({
      email: parsed.data,
      options: { emailRedirectTo: callback },
    });
    setSending(false);
    // Thông báo chung chung: không tiết lộ email đó đã có tài khoản hay chưa
    setStatus(
      error
        ? { ok: false, text: "Could not send the link. Please wait a minute and try again." }
        : { ok: true, text: "Check your inbox for a sign-in link." },
    );
  }

  async function oauth(provider: "github" | "google") {
    await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: callback } });
  }

  return (
    <div className="box">
      <form onSubmit={sendMagicLink} noValidate>
        <label htmlFor="email" className="lbl">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="row">
          <span />
          <button className="btn" disabled={sending}>
            {sending ? "Sending…" : "Send magic link"}
          </button>
        </div>
      </form>
      {status ? <p className={status.ok ? "okm" : "err"} role="status">{status.text}</p> : null}
      <p className="meta note">Or continue with</p>
      <div className="row start">
        <button className="btn ghost" onClick={() => oauth("github")}>GitHub</button>
        <button className="btn ghost" onClick={() => oauth("google")}>Google</button>
      </div>
    </div>
  );
}
