"use client";
// Nút "Sign in" trên thanh menu: nhớ trang đang đọc để quay lại sau khi đăng nhập
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { loginHref } from "@/lib/safe-redirect";
import { localePath, splitLocale } from "@/lib/i18n";
import { useT } from "@/components/LocaleProvider";

export function SignInLink() {
  const t = useT();
  const { locale, path } = splitLocale(usePathname() ?? "/");
  return (
    <Link className="btn" href={loginHref(localePath(locale, path))}>
      {t("Sign in", "Đăng nhập")}
    </Link>
  );
}
