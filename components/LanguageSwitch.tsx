"use client";
// Nút chuyển English / Tiếng Việt: mở đúng trang đang đọc ở ngôn ngữ kia và nhớ lựa chọn này,
// để lần sau web không tự chọn theo địa chỉ IP nữa.
import { usePathname } from "next/navigation";
import { LOCALE_COOKIE, LOCALE_NAMES, localePath, splitLocale, type Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

export function LanguageSwitch() {
  const other: Locale = useLocale() === "vi" ? "en" : "vi";
  const target = localePath(other, splitLocale(usePathname() ?? "/").path);
  return (
    // Thẻ <a> thường (tải lại cả trang) vì đổi ngôn ngữ là đổi toàn bộ khung trang
    <a
      className="lang"
      href={target}
      hrefLang={other}
      lang={other}
      onClick={(e) => {
        document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
        // Giữ ?q=... và #list=... để không mất nội dung đang xem
        e.currentTarget.href = target + window.location.search + window.location.hash;
      }}
    >
      {LOCALE_NAMES[other]}
    </a>
  );
}
