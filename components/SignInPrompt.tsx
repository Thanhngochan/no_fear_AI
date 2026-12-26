// Hộp mời đăng nhập ngay tại chỗ cần (bình luận, trả lời, mở chủ đề).
// Có Google/Apple thì đăng nhập 1 cú bấm; email là phương án phụ. Xong việc quay về `next`.
import Link from "@/components/SiteLink";
import { OAuthButtons, OAUTH_ENABLED } from "@/components/OAuthButtons";
import { loginHref } from "@/lib/safe-redirect";
import { localePath } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

// next: đường dẫn viết như bản tiếng Anh ("/forum/new"), ngôn ngữ được thêm ở đây
export async function SignInPrompt({ text, action, next }: { text: string; action: string; next: string }) {
  const locale = await getLocale();
  const back = localePath(locale, next);
  return (
    <div className="box">
      <p className="lead">{text}</p>
      <div className="row start">
        {OAUTH_ENABLED ? (
          <>
            <OAuthButtons next={back} />
            <Link className="btn ghost" href={loginHref(back)}>{locale === "vi" ? "Dùng email" : "Use email instead"}</Link>
          </>
        ) : (
          <Link className="btn" href={loginHref(back)}>{action}</Link>
        )}
      </div>
    </div>
  );
}
