"use client";
// Chọn English / Tiếng Việt (lá cờ trên đầu trang): mở đúng trang đang đọc ở ngôn ngữ kia và nhớ lựa chọn này,
// để lần sau web không tự chọn theo địa chỉ IP nữa.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LOCALES, LOCALE_COOKIE, LOCALE_NAMES, localePath, splitLocale, type Locale } from "@/lib/i18n";
import { useLocale, useT } from "@/components/LocaleProvider";

// Vẽ cờ bằng SVG vì Windows không hiện được cờ dạng emoji
function Flag({ locale }: { locale: Locale }) {
  return (
    <svg className="flag" viewBox="0 0 30 20" width="24" height="16" aria-hidden="true">
      {locale === "vi" ? (
        <>
          <path fill="#da251d" d="M0 0h30v20H0z" />
          <path fill="#ff0" d="m15 4 1.35 4.15h4.36l-3.53 2.56 1.35 4.15L15 12.29l-3.53 2.57 1.35-4.15-3.53-2.56h4.36z" />
        </>
      ) : (
        <>
          <path fill="#012169" d="M0 0h30v20H0z" />
          <path stroke="#fff" strokeWidth="4" d="m0 0 30 20M30 0 0 20" />
          <path stroke="#c8102e" strokeWidth="1.6" d="m0 0 30 20M30 0 0 20" />
          <path stroke="#fff" strokeWidth="6.6" d="M15 0v20M0 10h30" />
          <path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" />
        </>
      )}
    </svg>
  );
}

export function LanguageSwitch() {
  const t = useT();
  const current = useLocale();
  const { path } = splitLocale(usePathname() ?? "/");
  const box = useRef<HTMLDetailsElement>(null);

  // Bấm ra ngoài hoặc bấm Esc thì đóng lại
  useEffect(() => {
    const close = (e: Event) => {
      const el = box.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        el.querySelector("summary")?.focus();
      } else if (el.contains(e.target as Node)) return;
      el.open = false;
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", close);
    };
  }, []);

  return (
    <details className="lang" ref={box}>
      <summary aria-label={t("Language: English", "Ngôn ngữ: Tiếng Việt")}>
        <Flag locale={current} />
        <span className="lang-code">{current.toUpperCase()}</span>
        <svg viewBox="0 0 12 8" width="11" height="8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
        </svg>
      </summary>
      <ul>
        {LOCALES.map((l) => (
          <li key={l}>
            {/* Thẻ <a> thường (tải lại cả trang) vì đổi ngôn ngữ là đổi toàn bộ khung trang */}
            <a
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              aria-current={l === current ? "true" : undefined}
              onClick={(e) => {
                document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
                // Giữ ?q=... và #list=... để không mất nội dung đang xem
                e.currentTarget.href = localePath(l, path) + window.location.search + window.location.hash;
              }}
            >
              <Flag locale={l} />
              {LOCALE_NAMES[l]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
