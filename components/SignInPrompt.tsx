// Hộp mời đăng nhập ngay tại chỗ cần (bình luận, trả lời, mở chủ đề).
// Có Google thì đăng nhập 1 cú bấm; email là phương án phụ. Xong việc quay về `next`.
import Link from "next/link";
import { GoogleButton, GOOGLE_SIGNIN } from "@/components/GoogleButton";
import { loginHref } from "@/lib/safe-redirect";

export function SignInPrompt({ text, action, next }: { text: string; action: string; next: string }) {
  return (
    <div className="box">
      <p className="lead">{text}</p>
      <div className="row start">
        {GOOGLE_SIGNIN ? (
          <>
            <GoogleButton next={next} />
            <Link className="btn ghost" href={loginHref(next)}>Use email instead</Link>
          </>
        ) : (
          <Link className="btn" href={loginHref(next)}>{action}</Link>
        )}
      </div>
    </div>
  );
}
