// Câu đố "Nguồn nào mình bịa?": chơi nhanh, khoe điểm, rồi mời người chơi kiểm tra nguồn của chính họ.
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { FakeSourceQuiz } from "@/components/FakeSourceQuiz";
import { env } from "@/lib/env";
import { localePath, translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  const title = t("Which source did I make up?", "Nguồn nào mình bịa?");
  return pageMeta({
    locale,
    title,
    description: t(
      "Five rounds, three research papers each. Two are real, one is made up. Can you tell?",
      "Năm câu, mỗi câu ba bài nghiên cứu. Hai bài có thật, một bài bịa. Bạn đoán được không?",
    ),
    path: "/quiz",
    image: { url: localePath(locale, "/quiz/opengraph-image"), alt: title },
  });
}

export default async function QuizPage() {
  const t = await getT();
  return (
    <div className="band narrow quiz">
      <Link className="back" href="/">
        ← {t("Home", "Trang chủ")}
      </Link>
      <h1 className="ft">{t("Which source did I make up?", "Nguồn nào mình bịa?")}</h1>
      <p className="lead">
        {t("Three papers each time. Two are real, one is mine.", "Mỗi câu có ba bài. Hai bài có thật, một bài mình tự đặt ra.")}
      </p>
      <FakeSourceQuiz siteUrl={env.siteUrl} />
    </div>
  );
}
