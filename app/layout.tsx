import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import { getCurrentUser, getSiteCounts } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { SignInLink } from "@/components/SignInLink";
import { SiteNav, type NavLink } from "@/components/SiteNav";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "No Fear AI", template: "%s · No Fear AI" },
  description: "Clear answers about AI for students and working people, with sources you can check.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, counts] = await Promise.all([getCurrentUser(), getSiteCounts()]);
  // Thư viện / Forum còn trống thì ẩn khỏi menu (admin vẫn thấy để thêm nội dung đầu tiên)
  const links: NavLink[] = [
    { href: "/", label: "Home" },
    { href: "/start", label: "Start here" },
    { href: "/tools/paper-check", label: "Paper Check" },
    { href: "/topics", label: "Topics" },
    ...(counts.library || user?.isAdmin ? [{ href: "/library", label: "Library" }] : []),
    ...(counts.threads || user?.isAdmin ? [{ href: "/forum", label: "Forum" }] : []),
    { href: "/about", label: "About" },
  ];

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {!isSupabaseConfigured ? (
          <div className="demo">Demo mode: showing sample posts. Connect Supabase to enable sign-in and comments.</div>
        ) : null}
        <header className="top">
          <Link className="logo" href="/">
            No Fear AI
          </Link>
          <SiteNav links={links}>
            {user ? (
              <>
                {user.isAdmin ? <Link href="/admin">Admin</Link> : null}
                <span>
                  Hi, <strong>{user.name}</strong>
                </span>
                <form action="/auth/signout" method="post">
                  <button className="btn ghost">Sign out</button>
                </form>
              </>
            ) : (
              <SignInLink />
            )}
          </SiteNav>
        </header>
        <main>{children}</main>
        <footer>
          <span>© {new Date().getFullYear()} No Fear AI</span>
          <span>
            <Link href="/about#how-we-verify">How articles are checked</Link> · <Link href="/privacy">Privacy policy</Link>
          </span>
        </footer>
      </body>
    </html>
  );
}
