// Kiểm tra mã Cloudflare Turnstile ở SERVER (không tin trình duyệt).
// Chưa đặt TURNSTILE_SECRET_KEY thì cho qua, để chạy thử trên máy được.
export async function verifyTurnstile(token: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // Không gọi được Cloudflare: chặn lại cho an toàn
    return false;
  }
}
