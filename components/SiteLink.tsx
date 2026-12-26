"use client";
// Dùng thay next/link cho mọi link trong trang: viết href="/about" như thường,
// ở bản tiếng Việt link tự thành /vi/about.
import Link from "next/link";
import type { ComponentProps } from "react";
import { localePath } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

export default function SiteLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={localePath(useLocale(), href)} {...props} />;
}
