// Trang Forum: danh sách chủ đề, lọc bằng ?topic=<khoá trong TOPICS, lib/types.ts>
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { getThreads, requireForum } from "@/lib/forum";
import { getCurrentUser, parsePage } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { TOPICS, topicNames, type Topic } from "@/lib/types";
import { localePath, translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { loginHref } from "@/lib/safe-redirect";
import { Pager } from "@/components/Pager";

const INTRO = {
  en: "Ask anything about using AI at school or at work. Share a source, ask if it holds up, help each other.",
  vi: "Hỏi bất cứ điều gì về việc dùng AI khi đi học hay đi làm. Chia sẻ một nguồn, hỏi xem nó có đáng tin không, giúp đỡ lẫn nhau.",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta({ locale, title: locale === "vi" ? "Diễn đàn" : "Forum", description: INTRO[locale], path: "/forum" });
}

export default async function ForumPage({ searchParams }: { searchParams: Promise<{ topic?: string; page?: string }> }) {
  await requireForum();
  const { topic: raw, page: rawPage } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  const names = topicNames(locale);
  const topic = raw && Object.hasOwn(TOPICS, raw) ? (raw as Topic) : undefined;
  const page = parsePage(rawPage);
  const [{ items: threads, hasMore }, user] = await Promise.all([getThreads(topic, page), getCurrentUser()]);
  const pageHref = (n: number) => {
    const qs = new URLSearchParams();
    if (topic) qs.set("topic", topic);
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `/forum?${s}` : "/forum";
  };

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{t("Forum", "Diễn đàn")}</h1>
          <p className="meta">{INTRO[locale]}</p>
        </div>
        <Link className="btn" href={user ? "/forum/new" : loginHref(localePath(locale, "/forum/new"))}>
          {t("Start a thread", "Mở chủ đề mới")}
        </Link>
      </div>

      <div className="tools" aria-label={t("Filter threads", "Lọc chủ đề")}>
        <Link className={`chip${!topic ? " on" : ""}`} href="/forum">{t("All topics", "Tất cả")}</Link>
        {(Object.keys(TOPICS) as Topic[]).map((k) => (
          <Link key={k} className={`chip${topic === k ? " on" : ""}`} href={`/forum?topic=${k}`}>
            {names[k]}
          </Link>
        ))}
      </div>

      {threads.length ? (
        <ul className="threads">
          {threads.map((th) => (
            <li key={th.id}>
              <Link href={`/forum/${th.id}`}>
                <div className="meta">
                  <span className="tag t-topic">{names[th.topic]}</span>
                  <span>{th.author}{user?.id === th.user_id ? t(" (you)", " (bạn)") : ""}</span>
                  <span>{formatDate(th.created_at, true, locale)}</span>
                </div>
                <h3>{th.is_hidden ? t("Hidden for review", "Đang ẩn để xem lại") : th.title}</h3>
                <span className="count">
                  {th.reply_count} {t(th.reply_count === 1 ? "reply" : "replies", "trả lời")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">{t("No threads here yet. Start the first one!", "Chưa có chủ đề nào ở đây. Bạn mở chủ đề đầu tiên nhé!")}</div>
      )}
      <Pager page={page} hasMore={hasMore} href={pageHref} />
    </div>
  );
}
