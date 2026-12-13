"use client";
// Đăng nhập không mật khẩu:
//  - Magic link: Supabase gửi email chứa link đăng nhập 1 lần.
//  - OAuth: đăng nhập bằng GitHub/Google (bật provider trong Supabase trước).
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/validation";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  // Dùng địa chỉ web hiện tại (localhost khi chạy thử, tên miền thật khi đã deploy)
  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) return setStatus({ ok: false, text: "Enter a valid email." });
    if (TURNSTILE_SITE_KEY && !captcha) return setStatus({ ok: false, text: "Please complete the bot check." });

    setSending(true);
    const { error } = await createClient().auth.signInWithOtp({
      email: parsed.data,
      // captchaToken chỉ cần khi chị bật CAPTCHA trong Supabase (xem DEPLOY.md)
      options: { emailRedirectTo: callbackUrl(), captchaToken: captcha ?? undefined },
    });
    setSending(false);
    setCaptcha(null);
    setRound((r) => r + 1);
    // Thông báo chung chung: không tiết lộ email đó đã có tài khoản hay chưa
    setStatus(
      error
        ? { ok: false, text: "Could not send the link. Please wait a minute and try again." }
        : { ok: true, text: "Check your inbox for a sign-in link." },
    );
  }

  async function oauth(provider: "github" | "google") {
    await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl() } });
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
        <Turnstile key={round} onToken={setCaptcha} />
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
