import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { fontClasses } from "@/app/fonts";
import { getCurrentUser, getSiteCounts } from "@/lib/data";
import { env, isSupabaseConfigured } from "@/lib/env";
import { hasSession } from "@/lib/supabase/server";
import { isLocale, localePath, translator } from "@/lib/i18n";
import { defaultImage, pageLanguages, SITE_NAME, siteDescription, siteTitle } from "@/lib/seo";
import { LocaleProvider } from "@/components/LocaleProvider";
import { SignInLink } from "@/components/SignInLink";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { MenuIcon } from "@/components/MenuIcon";
import { SocialLinks } from "@/components/SocialLinks";
import { SiteShell, type NavLink } from "@/components/SiteShell";
import "../globals.css";

type Props = { params: Promise<{ locale: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const title = siteTitle(locale);
  const description = siteDescription(locale);
  return {
    // Link tương đối trong metadata (ảnh xem trước, canonical) được ghép với tên miền này
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s · ${SITE_NAME}` },
    description,
    alternates: pageLanguages(locale, "/"),
    openGraph: {
      title,
      description,
      url: localePath(locale, "/"),
      siteName: SITE_NAME,
      locale: locale === "vi" ? "vi_VN" : "en",
      type: "website",
      images: [defaultImage(locale)],
    },
    twitter: { card: "summary_large_image", title, description, images: [defaultImage(locale)] },
  };
}

async function Member({ hi }: { hi: string }) {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <>
      {user.isAdmin ? (
        <Link href="/admin">
          <MenuIcon href="/admin" />
          Admin
        </Link>
      ) : null}
      <p className="menu-hi">
        {hi}, <strong>{user.name}</strong>
      </p>
    </>
  );
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = translator(locale);
  // Không chờ hỏi Supabase "ai đang đăng nhập" ở đây, vì như vậy trang nào cũng hiện chậm: tên và mục Admin tới sau (Member)
  const [signedIn, counts] = await Promise.all([isSupabaseConfigured && hasSession(), getSiteCounts()]);
  // Diễn đàn chỉ lên menu khi đã mở (FORUM=on, xem lib/env.ts) và có chủ đề
  const links: NavLink[] = [
    { href: "/tools/reference-check", label: t("Reference Check", "Kiểm tra trích dẫn"), also: ["/tools/citation-match"] },
    { href: "/tools/paper-check", label: t("Paper Check", "Kiểm tra nghiên cứu") },
    // Công cụ cho sinh viên trong nước, chỉ có bản tiếng Việt
    ...(locale === "vi" ? [{ href: "/tools/thesis-check", label: "Bảo vệ luận văn" }] : []),
    { href: "/guides", label: t("Guides", "Hướng dẫn"), also: ["/posts", "/topics", "/tags", "/start"] },
    ...(env.forumOpen && counts.threads ? [{ href: "/forum", label: t("Forum", "Diễn đàn") }] : []),
    { href: "/about", label: t("About", "Giới thiệu") },
  ];

  return (
    <html lang={locale} className={fontClasses}>
      <body>
        <LocaleProvider locale={locale}>
        {!isSupabaseConfigured ? (
          <div className="demo">Demo mode: showing sample posts. Connect Supabase to enable sign-in and comments.</div>
        ) : null}
        <SiteShell
          links={links}
          account={
            signedIn ? (
              <form action={`/auth/signout?lang=${locale}`} method="post">
                <button className="btn ghost">{t("Sign out", "Đăng xuất")}</button>
              </form>
            ) : (
              <SignInLink />
            )
          }
          member={
            signedIn ? (
              <Suspense fallback={null}>
                <Member hi={t("Hi", "Chào")} />
              </Suspense>
            ) : null
          }
        >
          <main>{children}</main>
          <footer>
            <span>© {new Date().getFullYear()} No Fear AI</span>
            <SocialLinks />
            <span>
              <Link href="/about#how-we-verify">{t("How articles are checked", "Bài viết được kiểm chứng thế nào")}</Link> · <Link href="/privacy">{t("Privacy policy", "Chính sách riêng tư")}</Link>
            </span>
          </footer>
        </SiteShell>
        <SiteAnalytics />
        </LocaleProvider>
      </body>
    </html>
  );
}
