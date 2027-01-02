"use client";
// Nút "Continue with Google" / "Continue with Apple": Supabase OAuth (PKCE).
// Sau khi Google/Apple xác nhận, người dùng về /auth/callback, server đổi code lấy phiên
// rồi đưa về trang `next`. Mỗi nút chỉ hiện khi biến tương ứng = "on"
// (bật provider trong Supabase trước, nếu không nút sẽ dẫn tới trang lỗi).
import { useState, useSyncExternalStore } from "react";
import { useT } from "@/components/LocaleProvider";
import { isInAppBrowser } from "@/lib/in-app";
import { createClient } from "@/lib/supabase/client";

type Provider = "google" | "apple";

const ENABLED: Record<Provider, boolean> = {
  google: process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === "on",
  apple: process.env.NEXT_PUBLIC_APPLE_SIGNIN === "on",
};

export const OAUTH_ENABLED = ENABLED.google || ENABLED.apple;

const never = () => () => {};
/** Đang ở trong trình duyệt của một app, nơi Google chặn đăng nhập. Máy chủ chưa biết nên lúc đầu luôn là false. */
export const useInApp = () => useSyncExternalStore(never, () => isInAppBrowser(navigator.userAgent), () => false);

const LABEL: Record<Provider, string> = { google: "Google", apple: "Apple" };

function Logo({ provider }: { provider: Provider }) {
  if (provider === "apple") {
    return (
      <svg aria-hidden="true" width="16" height="18" viewBox="0 0 814 1000">
        <path fill="currentColor" d="M788 341c-6 4-108 62-108 190 0 149 131 201 135 202-1 3-21 72-69 142-43 62-88 123-156 123s-86-39-164-39c-76 0-103 41-166 41s-106-57-156-128C46 790 0 664 0 545c0-191 124-292 246-292 65 0 119 43 160 43 39 0 100-45 174-45 28 0 129 2 196 97zM554 158c31-37 53-88 53-139 0-7-1-14-2-19-50 2-110 34-146 76-28 32-55 83-55 135 0 8 1 15 2 18 3 1 9 1 14 1 45 0 102-30 134-72z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

// onLeave: gọi ngay trước khi rời trang, để nhớ việc đang làm dở
export function OAuthButtons({ next, onLeave }: { next: string; onLeave?: () => void }) {
  const t = useT();
  const inApp = useInApp();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [failed, setFailed] = useState<Provider | null>(null);

  async function go(provider: Provider) {
    setBusy(provider);
    setFailed(null);
    onLeave?.();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo } });
    // Thành công thì trình duyệt đã chuyển sang Google/Apple; chỉ tới đây khi có lỗi
    if (error) {
      setBusy(null);
      setFailed(provider);
    }
  }

  if (inApp) return null;
  return (
    <>
      {(Object.keys(ENABLED) as Provider[])
        .filter((p) => ENABLED[p])
        .map((p) => (
          <button key={p} type="button" className={`btn ${p}`} onClick={() => go(p)} disabled={busy !== null}>
            <Logo provider={p} />
            {busy === p ? t(`Opening ${LABEL[p]}…`, `Đang mở ${LABEL[p]}…`) : t(`Continue with ${LABEL[p]}`, `Tiếp tục với ${LABEL[p]}`)}
          </button>
        ))}
      {failed ? <p className="err" role="status">{t(
        `Could not reach ${LABEL[failed]} sign-in. Please try again.`,
        `Không mở được trang đăng nhập ${LABEL[failed]}. Bạn thử lại nhé.`,
      )}</p> : null}
    </>
  );
}
