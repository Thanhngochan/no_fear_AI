"use client";
// Dùng thay next/link cho mọi link trong trang: viết href="/about" như thường,
// ở bản tiếng Việt link tự thành /vi/about.
// Link cũng lo phần "bấm là mở nhanh": rê chuột hoặc chạm vào thì tải trước cả trang đó,
// và nếu trang vẫn chưa kịp về thì hiện một vạch chạy trên đầu màn hình để biết web đã nhận cú bấm.
import Link, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { localePath } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

function Pending() {
  const { pending } = useLinkStatus();
  // Đặt ở <body>, vì position:fixed không chạy đúng bên trong thẻ bài viết đang có hiệu ứng
  return pending ? createPortal(<span className="nav-wait" aria-hidden="true" />, document.body) : null;
}

export default function SiteLink({ href, children, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const [likely, setLikely] = useState(false);
  // Link có "?" là chạy công cụ (ví dụ tra một bài báo): không chạy trước khi người đọc thật sự bấm
  const warm = href.includes("?") ? undefined : () => setLikely(true);
  return (
    <Link
      href={localePath(useLocale(), href)}
      onPointerEnter={warm}
      onTouchStart={warm}
      onFocus={warm}
      prefetch={likely ? true : undefined}
      {...props}
    >
      {children}
      <Pending />
    </Link>
  );
}
