import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";
import type { Translate } from "@/lib/i18n";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Sign in", "Đăng nhập") };
}

// Mã lý do do /auth/callback đặt (không hiện chữ lấy từ URL, tránh bị lợi dụng để lừa người đọc)
const errors = (t: Translate): Record<string, string> => ({
  expired: t(
    "That sign-in link has expired or was already used. Ask for a new code below.",
    "Link đăng nhập này đã hết hạn hoặc đã dùng rồi. Bạn xin mã mới ở dưới nhé.",
  ),
  cancelled: t("Sign-in was cancelled. Please try again.", "Đăng nhập đã bị huỷ. Bạn thử lại nhé."),
  provider: t(
    "Google or Apple could not complete the sign-in. Please try again in a moment, or use email instead.",
    "Google hoặc Apple chưa hoàn tất việc đăng nhập. Bạn thử lại sau ít phút, hoặc dùng email nhé.",
  ),
  session: t(
    "Sign-in could not be completed in this browser. Ask for a new code below and type it here.",
    "Chưa đăng nhập được trên trình duyệt này. Bạn xin mã mới ở dưới rồi gõ mã ngay tại đây nhé.",
  ),
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const t = await getT();
  const messages = errors(t);
  const nextPath = safeNextPath(next);
  // Đã đăng nhập rồi thì không cần form: quay về trang đang đọc
  if (isSupabaseConfigured && (await getCurrentUser())) redirect(nextPath);
  return (
    <div className="band">
      <article className="narrow">
        <h1>{t("Sign in", "Đăng nhập")}</h1>
        <p className="meta">
          {t(
            "Sign in to save your reference lists, open them on another device, and comment on guides. No password needed. Checking sources works without an account.",
            "Đăng nhập để lưu danh mục tài liệu tham khảo, mở lại trên máy khác, và bình luận dưới bài. Không cần mật khẩu. Kiểm tra nguồn thì không cần tài khoản.",
          )}
        </p>
        {error ? <p className="err" role="alert">{Object.hasOwn(messages, error) ? messages[error] : messages.session}</p> : null}
        {isSupabaseConfigured ? (
          <LoginForm next={nextPath} />
        ) : (
          <div className="box">
            <p className="lead">Sign-in turns on after you connect Supabase (see README).</p>
          </div>
        )}
      </article>
    </div>
  );
}
