"use client";
// Ô đăng ký nhận tin qua email. Kiểm tra thật nằm ở Server Action (app/actions/subscribe.ts).
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { subscribe, type SubscribeState } from "@/app/actions/subscribe";
import { Turnstile } from "@/components/Turnstile";

export function NewsletterForm({ source }: { source: "home" | "paper-check" }) {
  const [state, formAction, pending] = useActionState<SubscribeState, FormData>(subscribe, null);
  const [round, setRound] = useState(0);
  const id = `nl-${source}`;

  // Mỗi mã chống bot chỉ dùng được 1 lần: tạo mã mới sau mỗi lần gửi
  useEffect(() => {
    if (state) setRound((r) => r + 1);
  }, [state]);

  return (
    <section className="box newsletter" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>Get new articles by email</h2>
      <p>
        One short email when something new is published: plain-language answers about AI, with sources. No spam,
        and you can stop at any time.
      </p>
      {state?.ok ? (
        <p className="okm" role="status">
          {state.message}
        </p>
      ) : (
        <form action={formAction} className="pc-form">
          <input type="hidden" name="source" value={source} />
          <label htmlFor={id} className="sr-only">
            Email address
          </label>
          <input
            id={id}
            name="email"
            type="email"
            className="search"
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
            required
          />
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Signing up…" : "Sign up"}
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
        Your email is only used for these updates. See the <Link href="/privacy#email">privacy policy</Link>.
      </p>
    </section>
  );
}
