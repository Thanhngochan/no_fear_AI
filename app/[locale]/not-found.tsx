import Link from "@/components/SiteLink";
import { getT } from "@/lib/i18n-server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="band">
      <div className="empty">
        {t("Page not found.", "Không tìm thấy trang này.")} <Link href="/">{t("Back to home", "Về trang chủ")}</Link>
      </div>
    </div>
  );
}
