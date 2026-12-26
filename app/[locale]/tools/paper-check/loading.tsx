// Hiện trong lúc chờ Crossref và OpenAlex trả lời
import { getT } from "@/lib/i18n-server";

export default async function Loading() {
  const t = await getT();
  return (
    <div className="band wide pc">
      <h1 className="ft">{t("Paper Check", "Kiểm tra bài nghiên cứu")}</h1>
      <div className="empty" role="status">
        {t(
          "Checking the paper against Crossref, Retraction Watch and OpenAlex…",
          "Đang đối chiếu với Crossref, Retraction Watch và OpenAlex…",
        )}
      </div>
    </div>
  );
}
