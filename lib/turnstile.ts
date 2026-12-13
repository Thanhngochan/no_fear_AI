// Chỗ dành sẵn cho Cloudflare Turnstile (chống bot), bật ở giai đoạn sau.
// Khi chưa có TURNSTILE_SECRET_KEY thì luôn cho qua (để chạy thử trên máy).
export async function verifyTurnstile(token: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
  });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}
