"use client";
// Nút "Sign in" trên thanh menu: nhớ trang đang đọc để quay lại sau khi đăng nhập
import Link from "next/link";
import { usePathname } from "next/navigation";
import { loginHref } from "@/lib/safe-redirect";

export function SignInLink() {
  const pathname = usePathname() ?? "/";
  return (
    <Link className="btn" href={loginHref(pathname)}>
      Sign in
    </Link>
  );
}
