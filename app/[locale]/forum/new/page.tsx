import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { requireForum } from "@/lib/forum";
import { isSupabaseConfigured } from "@/lib/env";
import { ThreadForm } from "@/components/ThreadForm";
import { ForumRules } from "@/components/ForumRules";
import { loginHref } from "@/lib/safe-redirect";
import { localePath, translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Start a thread", "Mở chủ đề mới") };
}

export default async function NewThreadPage() {
  await requireForum();
  const locale = await getLocale();
  const t = translator(locale);
  // Chưa đăng nhập thì chuyển sang trang đăng nhập, xong quay lại đây
  if (isSupabaseConfigured && !(await getCurrentUser())) redirect(loginHref(localePath(locale, "/forum/new")));

  return (
    <div className="band">
      <article>
        <Link className="back" href="/forum">← {t("Forum", "Diễn đàn")}</Link>
        <h1>{t("Start a thread", "Mở chủ đề mới")}</h1>
        {isSupabaseConfigured ? (
          <ThreadForm />
        ) : (
          <div className="box">
            <p className="lead">Posting turns on after you connect Supabase (see README).</p>
          </div>
        )}
        <ForumRules />
      </article>
    </div>
  );
}
