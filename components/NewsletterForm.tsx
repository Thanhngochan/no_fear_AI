"use client";
// Ô đăng ký nhận tin qua email. Kiểm tra thật nằm ở Server Action (app/actions/subscribe.ts).
import Link from "@/components/SiteLink";
import { useActionState, useEffect, useState } from "react";
import { subscribe, type SubscribeState } from "@/app/actions/subscribe";
import { useT } from "@/components/LocaleProvider";
import { Turnstile } from "@/components/Turnstile";

export function NewsletterForm({ source }: { source: "guides" | "paper-check" }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SubscribeState, FormData>(subscribe, null);
  const [round, setRound] = useState(0);
  const id = `nl-${source}`;

  // Mỗi mã chống bot chỉ dùng được 1 lần: tạo mã mới sau mỗi lần gửi
  useEffect(() => {
    if (state) setRound((r) => r + 1);
  }, [state]);

  return (
    <section className="box newsletter" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{t("Get new articles by email", "Nhận bài mới qua email")}</h2>
      <p>
        {t(
          "One short email when something new is published: plain-language answers about AI, with sources. No spam, and you can stop at any time.",
          "Một email ngắn mỗi khi có bài mới: giải đáp về AI bằng lời dễ hiểu, có nguồn. Không spam, và bạn dừng nhận lúc nào cũng được.",
        )}
      </p>
      {state?.ok ? (
        <p className="okm" role="status">
          {state.message}
        </p>
      ) : (
        <form action={formAction} className="pc-form">
          <input type="hidden" name="source" value={source} />
          <label htmlFor={id} className="sr-only">
            {t("Email address", "Địa chỉ email")}
          </label>
          <input
            id={id}
            name="email"
            type="email"
            className="search"
            placeholder={t("you@example.com", "ban@example.com")}
            autoComplete="email"
            maxLength={254}
            required
          />
          <button className="btn" type="submit" disabled={pending}>
            {pending ? t("Signing up…", "Đang đăng ký…") : t("Sign up", "Đăng ký")}
          </button>
          <Turnstile key={round} />
        </form>
      )}
      {state && !state.ok ? (
        <p className="err" role="status">
          {state.message}
        </p>
      ) : null}
      <p className="meta">
        <span>
          {t("Your email is only used for these updates. See the", "Email của bạn chỉ dùng để gửi các tin này. Xem")}{" "}
          <Link href="/privacy#email">{t("privacy policy", "chính sách riêng tư")}</Link>.
        </span>
      </p>
    </section>
  );
}
