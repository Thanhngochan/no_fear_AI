"use client";
// Cloudflare Turnstile: ô "Tôi là người" chống bot, miễn phí.
// Chưa đặt NEXT_PUBLIC_TURNSTILE_SITE_KEY thì component này không hiện gì.
// Widget tự thêm ô ẩn "cf-turnstile-response" vào form; server kiểm tra lại (lib/turnstile.ts).
import Script from "next/script";
import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

// Mỗi mã chỉ dùng được 1 lần: sau mỗi lần gửi form, đổi `key` của component để tạo mã mới.
export function Turnstile({ onToken }: { onToken?: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let widgetId: string | undefined;
    let stopped = false;
    // Đợi script của Cloudflare tải xong rồi mới vẽ widget
    const tryRender = () => {
      if (stopped || !box.current) return;
      if (!window.turnstile) return void setTimeout(tryRender, 200);
      widgetId = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token: string) => callback.current?.(token),
        "expired-callback": () => callback.current?.(null),
        "error-callback": () => callback.current?.(null),
      });
    };
    tryRender();
    return () => {
      stopped = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, []);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />
      <div ref={box} className="turnstile" />
    </>
  );
}
