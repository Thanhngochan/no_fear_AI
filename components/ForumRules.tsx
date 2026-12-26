import { getT } from "@/lib/i18n-server";

export async function ForumRules() {
  const t = await getT();
  return (
    <div className="box guard">
      <strong>{t("Forum rules", "Nội quy diễn đàn")}</strong>
      <ul>
        <li>{t("Be kind. Disagree with ideas, not people.", "Hãy tử tế. Tranh luận về ý kiến, không công kích cá nhân.")}</li>
        <li>
          {t(
            "No personal data: phone numbers, addresses, ID numbers.",
            "Không đăng thông tin cá nhân: số điện thoại, địa chỉ, số căn cước.",
          )}
        </li>
        <li>{t("No cheating help during live exams.", "Không giúp gian lận khi đang thi.")}</li>
        <li>
          {t(
            "Security topics are for learning and defence only.",
            "Chủ đề bảo mật chỉ để học và tự bảo vệ mình.",
          )}
        </li>
      </ul>
    </div>
  );
}
