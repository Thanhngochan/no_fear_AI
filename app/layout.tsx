import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import { getCurrentUser, getSiteCounts } from "@/lib/data";
import { env, isSupabaseConfigured } from "@/lib/env";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/seo";
import { SignInLink } from "@/components/SignInLink";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { SiteNav, type NavLink } from "@/components/SiteNav";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  // Link tương đối trong metadata (ảnh xem trước, canonical) được ghép với tên miền này
  metadataBase: new URL(env.siteUrl),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    locale: "en",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, counts] = await Promise.all([getCurrentUser(), getSiteCounts()]);
  // Thư viện / Forum còn trống thì ẩn khỏi menu (admin vẫn thấy để thêm nội dung đầu tiên)
  const links: NavLink[] = [
    { href: "/", label: "Home" },
    { href: "/start", label: "Start here" },
    { href: "/tools/reference-check", label: "Reference Check" },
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
        <SiteAnalytics />
      </body>
    </html>
  );
}
