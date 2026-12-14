"use client";
// Đăng nhập không mật khẩu:
//  - Google / Apple (OAuth): 1 cú bấm, hiện khi NEXT_PUBLIC_GOOGLE_SIGNIN / NEXT_PUBLIC_APPLE_SIGNIN = on.
//  - Magic link: Supabase gửi email chứa link đăng nhập 1 lần (phương án phụ).
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/validation";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { OAuthButtons, OAUTH_ENABLED } from "@/components/OAuthButtons";

// Lỗi gửi email -> câu báo dễ hiểu. Supabase trả 429 khi chạm giới hạn gửi email:
//  - "after N seconds": cùng một email gửi lại quá nhanh (chờ vài chục giây)
//  - còn lại: hết hạn mức email của cả web trong giờ này (SMTP mặc định rất thấp)
function sendErrorText(error: { status?: number; code?: string; message: string }): string {
  const limited = error.status === 429 || error.code?.startsWith("over_") === true;
  if (!limited) return "Could not send the link. Please try again in a moment.";
  const wait = /after (\d+) seconds?/i.exec(error.message)?.[1];
  if (wait) return `A link was just sent. You can request another one in ${wait} seconds.`;
  return OAUTH_ENABLED
    ? "Too many sign-in emails were sent in the last hour. Please use a sign-in button above, or try email again later."
    : "Too many sign-in emails were sent in the last hour. Please try again later. If you already received a link, you can still use it.";
}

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
      // captchaToken: chỉ cần khi bật CAPTCHA trong Supabase (xem DEPLOY.md)
      options: { emailRedirectTo: callbackUrl(), captchaToken: captcha ?? undefined },
    });
    setSending(false);
    setCaptcha(null);
    setRound((r) => r + 1);
    // Thông báo chung chung: không tiết lộ email đó đã có tài khoản hay chưa
    setStatus(error ? { ok: false, text: sendErrorText(error) } : { ok: true, text: "Check your inbox for a sign-in link." });
  }

  return (
    <div className="box">
      {OAUTH_ENABLED ? (
        <>
          <div className="row start">
            <OAuthButtons next={next} />
          </div>
          <p className="meta note">Or get a sign-in link by email</p>
        </>
      ) : null}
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
          <button className={OAUTH_ENABLED ? "btn ghost" : "btn"} disabled={sending}>
            {sending ? "Sending…" : "Send magic link"}
          </button>
        </div>
      </form>
      {status ? <p className={status.ok ? "okm" : "err"} role="status">{status.text}</p> : null}
    </div>
  );
}
