"use client";
// Đăng nhập không mật khẩu:
//  - Google / Apple (OAuth): 1 cú bấm, hiện khi NEXT_PUBLIC_GOOGLE_SIGNIN / NEXT_PUBLIC_APPLE_SIGNIN = on.
//  - Mã trong email: gõ mã ngay tại chỗ, nên chạy được cả trong trình duyệt của app Threads, Instagram.
// Mã chỉ có trong email khi mẫu email của Supabase có {{ .Token }} (DEPLOY.md, bước 4). Mẫu cũ chỉ có link thì link vẫn dùng được.
// onDone: dùng khi đặt ngay trong một trang (nút lưu danh mục). Không có onDone thì đăng nhập xong sẽ chuyển tới `next`.
import { useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/validation";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { useT } from "@/components/LocaleProvider";
import type { Translate } from "@/lib/i18n";
import { OAuthButtons, OAUTH_ENABLED, useInApp } from "@/components/OAuthButtons";

// Lỗi gửi email -> câu báo dễ hiểu. Supabase trả 429 khi chạm giới hạn gửi email:
//  - "after N seconds": cùng một email gửi lại quá nhanh (chờ vài chục giây)
//  - còn lại: hết hạn mức email của cả web trong giờ này
function sendErrorText(error: { status?: number; code?: string; message: string }, t: Translate): string {
  const limited = error.status === 429 || error.code?.startsWith("over_") === true;
  if (!limited) return t("Could not send the email. Please try again in a moment.", "Chưa gửi được email. Bạn thử lại sau ít phút nhé.");
  const wait = /after (\d+) seconds?/i.exec(error.message)?.[1];
  if (wait) {
    return t(
      `A code was just sent. You can ask for another one in ${wait} seconds.`,
      `Mã vừa được gửi. Bạn có thể xin mã mới sau ${wait} giây.`,
    );
  }
  return t(
    "Too many sign-in emails were sent in the last hour. Please try again later. If you already have a code, it still works.",
    "Trong một giờ qua đã gửi quá nhiều email đăng nhập. Bạn thử lại sau nhé. Nếu đã nhận được mã, bạn vẫn dùng mã đó được.",
  );
}

type Status = { ok: boolean; text: string } | null;

export function LoginForm({ next, onDone, onLeave }: { next: string; onDone?: () => void; onLeave?: () => void }) {
  const t = useT();
  const id = useId();
  const inApp = useInApp();
  const oauth = OAUTH_ENABLED && !inApp;
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) return setStatus({ ok: false, text: t("Enter a valid email.", "Email chưa đúng.") });
    if (TURNSTILE_SITE_KEY && !captcha) return setStatus({ ok: false, text: t("Please complete the bot check.", "Bạn hoàn thành bước xác nhận không phải robot nhé.") });

    setBusy(true);
    setStatus(null);
    // Mẫu email cũ chỉ có link: bấm link là rời trang này, nên phải nhớ việc đang làm dở
    onLeave?.();
    const { error } = await createClient().auth.signInWithOtp({
      email: parsed.data,
      options: {
        // Dùng địa chỉ web hiện tại (localhost khi chạy thử, tên miền thật khi đã deploy)
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        // captchaToken: chỉ cần khi bật CAPTCHA trong Supabase (xem DEPLOY.md)
        captchaToken: captcha ?? undefined,
      },
    });
    setBusy(false);
    setCaptcha(null);
    setRound((r) => r + 1);
    if (error) return setStatus({ ok: false, text: sendErrorText(error, t) });
    setSentTo(parsed.data);
    setCode("");
    if (sentTo) setStatus({ ok: true, text: t("A new code is on its way.", "Mã mới đang được gửi.") });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.length < 6) return setStatus({ ok: false, text: t("Type the whole code from the email.", "Bạn gõ đủ mã trong email nhé.") });
    setBusy(true);
    setStatus(null);
    const { error } = await createClient().auth.verifyOtp({ email: sentTo, token: code, type: "email" });
    if (!error) {
      if (onDone) return onDone();
      // Tải lại cả trang để máy chủ thấy phiên đăng nhập mới
      return window.location.assign(next);
    }
    setBusy(false);
    setStatus({
      ok: false,
      text:
        error.status === 429
          ? t("Too many tries. Wait a minute, then try again.", "Bạn thử quá nhiều lần. Đợi một phút rồi thử lại nhé.")
          : error.code === "otp_expired" || error.status === 403
            ? t("That code is wrong or has expired. Check the newest email, or ask for a new code.", "Mã chưa đúng hoặc đã hết hạn. Bạn xem email mới nhất, hoặc xin mã mới.")
            : t("Could not check the code. Please try again.", "Chưa kiểm tra được mã. Bạn thử lại nhé."),
    });
  }

  const note = status ? <p className={status.ok ? "okm" : "err"} role="status">{status.text}</p> : null;

  if (sentTo) {
    return (
      <div className="box">
        <form onSubmit={verify} noValidate>
          <label htmlFor={`${id}-code`} className="lbl">
            {t("Type the code from your email", "Gõ mã trong email")}
          </label>
          <p className="meta">
            <span>
              {t("Sent to", "Đã gửi tới")} <strong>{sentTo}</strong>. {t("Nothing there? Look in your spam folder.", "Chưa thấy? Bạn xem cả mục thư rác.")}
            </span>
          </p>
          <input
            id={`${id}-code`}
            className="input code-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={12}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
          />
          <div className="row start code-go">
            <button className="btn" disabled={busy}>
              {busy ? t("Checking…", "Đang kiểm tra…") : t("Sign in", "Đăng nhập")}
            </button>
            <button type="button" className="chip sm" disabled={busy} onClick={() => void send()}>
              {t("Send a new code", "Gửi mã mới")}
            </button>
            <button
              type="button"
              className="chip sm"
              disabled={busy}
              onClick={() => {
                setSentTo("");
                setStatus(null);
              }}
            >
              {t("Change email", "Đổi email")}
            </button>
          </div>
          <Turnstile key={round} onToken={setCaptcha} />
        </form>
        {note}
        <p className="meta">
          <span>
            {t("If the email has a link and no code, open the link in this same browser.", "Nếu email chỉ có link mà không có mã, bạn mở link bằng đúng trình duyệt này.")}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="box">
      {oauth ? (
        <>
          <div className="row start">
            <OAuthButtons next={next} onLeave={onLeave} />
          </div>
          <p className="meta note">{t("Or get a code by email", "Hoặc nhận mã qua email")}</p>
        </>
      ) : null}
      <form onSubmit={send} noValidate>
        <label htmlFor={`${id}-email`} className="lbl">
          Email
        </label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Turnstile key={round} onToken={setCaptcha} />
        <div className="row">
          <span />
          <button className={oauth ? "btn ghost" : "btn"} disabled={busy}>
            {busy ? t("Sending…", "Đang gửi…") : t("Email me a code", "Gửi mã cho mình")}
          </button>
        </div>
      </form>
      {note}
      {OAUTH_ENABLED && inApp ? (
        <p className="meta">
          <span>
            {t("Google does not allow sign-in inside this app's browser. Email works here, or open the page in Safari or Chrome.", "Google không cho đăng nhập trong trình duyệt của app này. Bạn dùng email, hoặc mở trang bằng Safari hay Chrome nhé.")}
          </span>
        </p>
      ) : null}
    </div>
  );
}
